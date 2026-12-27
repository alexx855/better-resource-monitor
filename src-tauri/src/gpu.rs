//! GPU utilization monitoring
//!
//! Platform-specific implementations:
//! - macOS: Uses IOAccelerator via public IOKit APIs for Apple Silicon device utilization
//! - Linux: Uses NVML (NVIDIA Management Library) for NVIDIA GPU utilization

#[cfg(target_os = "macos")]
mod macos {
    use std::ffi::c_void;

    use core_foundation::base::{kCFAllocatorDefault, CFType, TCFType};
    use core_foundation::dictionary::{CFDictionary, CFDictionaryRef, CFMutableDictionaryRef};
    use core_foundation::number::CFNumber;
    use core_foundation::string::CFString;

    #[allow(non_camel_case_types)]
    type io_object_t = u32;
    #[allow(non_camel_case_types)]
    type io_iterator_t = u32;
    #[allow(non_camel_case_types)]
    type io_registry_entry_t = u32;
    #[allow(non_camel_case_types)]
    type kern_return_t = i32;

    const KERN_SUCCESS: kern_return_t = 0;
    const IO_OBJECT_NULL: io_object_t = 0;

    #[link(name = "IOKit", kind = "framework")]
    unsafe extern "C" {
        fn IOServiceMatching(name: *const i8) -> CFMutableDictionaryRef;
        fn IOServiceGetMatchingServices(
            main_port: u32,
            matching: CFDictionaryRef,
            existing: *mut io_iterator_t,
        ) -> kern_return_t;
        fn IOIteratorNext(iterator: io_iterator_t) -> io_object_t;
        fn IORegistryEntryCreateCFProperties(
            entry: io_registry_entry_t,
            properties: *mut CFMutableDictionaryRef,
            allocator: *const c_void,
            options: u32,
        ) -> kern_return_t;
        fn IOObjectRelease(object: io_object_t) -> kern_return_t;
    }

    fn read_gpu_utilization(service: io_registry_entry_t) -> Option<f32> {
        unsafe {
            let mut props: CFMutableDictionaryRef = std::ptr::null_mut();
            let kr = IORegistryEntryCreateCFProperties(service, &mut props, kCFAllocatorDefault, 0);

            if kr != KERN_SUCCESS || props.is_null() {
                return None;
            }

            let props: CFDictionary = TCFType::wrap_under_create_rule(props.cast_const());
            let property = |dict: &CFDictionary, key| {
                let key = CFString::from_static_string(key);
                let value = *dict.find(key.as_CFTypeRef())?;
                if value.is_null() {
                    return None;
                }
                Some(CFType::wrap_under_get_rule(value))
            };
            let stats =
                property(&props, "PerformanceStatistics")?.downcast_into::<CFDictionary>()?;
            let usage = property(&stats, "Device Utilization %")?.downcast_into::<CFNumber>()?;
            Some(usage.to_i64()?.clamp(0, 100) as f32)
        }
    }

    pub struct GpuSampler {
        service: io_registry_entry_t,
    }

    impl GpuSampler {
        pub fn new() -> Option<Self> {
            unsafe {
                let matching = IOServiceMatching(c"IOAccelerator".as_ptr());
                if matching.is_null() {
                    return None;
                }

                let mut iterator: io_iterator_t = IO_OBJECT_NULL;
                let kr =
                    IOServiceGetMatchingServices(0, matching as CFDictionaryRef, &mut iterator);
                if kr != KERN_SUCCESS || iterator == IO_OBJECT_NULL {
                    return None;
                }

                loop {
                    let service = IOIteratorNext(iterator);
                    if service == IO_OBJECT_NULL {
                        IOObjectRelease(iterator);
                        return None;
                    }

                    if read_gpu_utilization(service).is_some() {
                        IOObjectRelease(iterator);
                        return Some(Self { service });
                    }

                    IOObjectRelease(service);
                }
            }
        }

        pub fn sample(&mut self) -> Option<f32> {
            read_gpu_utilization(self.service)
        }
    }

    impl Drop for GpuSampler {
        fn drop(&mut self) {
            unsafe {
                IOObjectRelease(self.service);
            }
        }
    }
}

#[cfg(not(any(target_os = "macos", target_os = "linux")))]
mod unavailable {
    pub struct GpuSampler;

    impl GpuSampler {
        pub fn new() -> Option<Self> {
            None
        }

        pub fn sample(&mut self) -> Option<f32> {
            None
        }
    }
}

#[cfg(target_os = "linux")]
mod linux {
    use nvml_wrapper::Nvml;

    pub struct GpuSampler {
        nvml: Nvml,
        device_count: u32,
    }

    impl GpuSampler {
        /// Creates a new GPU sampler for NVIDIA GPUs via NVML.
        /// Returns None if NVML cannot be initialized (no NVIDIA driver) or no GPU found.
        pub fn new() -> Option<Self> {
            let nvml = Nvml::init().ok()?;
            let device_count = nvml.device_count().ok()?;
            if device_count == 0 {
                return None;
            }

            Some(Self { nvml, device_count })
        }

        /// Samples current GPU utilization percentage (max across all NVIDIA GPUs).
        pub fn sample(&mut self) -> Option<f32> {
            (0..self.device_count)
                .filter_map(|i| {
                    self.nvml
                        .device_by_index(i)
                        .ok()
                        .and_then(|d| d.utilization_rates().ok())
                        .map(|r| r.gpu as f32)
                })
                .reduce(f32::max)
        }
    }
}

#[cfg(target_os = "macos")]
pub use macos::GpuSampler;

#[cfg(target_os = "linux")]
pub use linux::GpuSampler;

#[cfg(not(any(target_os = "macos", target_os = "linux")))]
pub use unavailable::GpuSampler;
