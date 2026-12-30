//! Deterministic spatial mathematics shared by native tools and browser WebAssembly.

const EARTH_MEAN_RADIUS_M: f64 = 6_371_008.8;

fn lattice_hash(x: i64, z: i64, seed: u32) -> f64 {
    let mut value = (x as u64).wrapping_mul(0x9E37_79B1_85EB_CA87)
        ^ (z as u64).wrapping_mul(0xC2B2_AE3D_27D4_EB4F)
        ^ u64::from(seed).wrapping_mul(0x1656_67B1_9E37_79F9);
    value ^= value >> 30;
    value = value.wrapping_mul(0xBF58_476D_1CE4_E5B9);
    value ^= value >> 27;
    value = value.wrapping_mul(0x94D0_49BB_1331_11EB);
    value ^= value >> 31;
    (value as f64 / u64::MAX as f64) * 2.0 - 1.0
}

fn smooth(value: f64) -> f64 { value * value * (3.0 - 2.0 * value) }

fn value_noise(x: f64, z: f64, seed: u32) -> f64 {
    let x0 = x.floor() as i64;
    let z0 = z.floor() as i64;
    let tx = smooth(x - x.floor());
    let tz = smooth(z - z.floor());
    let a = lattice_hash(x0, z0, seed);
    let b = lattice_hash(x0 + 1, z0, seed);
    let c = lattice_hash(x0, z0 + 1, seed);
    let d = lattice_hash(x0 + 1, z0 + 1, seed);
    let top = a + (b - a) * tx;
    let bottom = c + (d - c) * tx;
    top + (bottom - top) * tz
}

/// Multi-frequency deterministic terrain elevation in metres.
#[unsafe(no_mangle)]
pub extern "C" fn terrain_height(x: f64, z: f64, seed: u32) -> f64 {
    let mut amplitude = 1.0;
    let mut frequency = 0.008;
    let mut total = 0.0;
    let mut normalization = 0.0;
    for octave in 0..5 {
        total += value_noise(x * frequency, z * frequency, seed.wrapping_add(octave)) * amplitude;
        normalization += amplitude;
        amplitude *= 0.48;
        frequency *= 2.07;
    }
    total / normalization * 8.0
}

/// Spherical great-circle distance in metres, with input validation.
#[unsafe(no_mangle)]
pub extern "C" fn distance_meters(lat1: f64, lon1: f64, lat2: f64, lon2: f64) -> f64 {
    if !lat1.is_finite() || !lon1.is_finite() || !lat2.is_finite() || !lon2.is_finite()
        || lat1.abs() > 90.0 || lat2.abs() > 90.0 || lon1.abs() > 180.0 || lon2.abs() > 180.0 {
        return f64::NAN;
    }
    let radians = std::f64::consts::PI / 180.0;
    let d_lat = (lat2 - lat1) * radians;
    let d_lon = (lon2 - lon1) * radians;
    let lat1 = lat1 * radians;
    let lat2 = lat2 * radians;
    let a = (d_lat / 2.0).sin().powi(2)
        + lat1.cos() * lat2.cos() * (d_lon / 2.0).sin().powi(2);
    EARTH_MEAN_RADIUS_M * 2.0 * a.sqrt().atan2((1.0 - a).sqrt())
}


/// Local east offset in metres using a small-area equirectangular projection.
#[unsafe(no_mangle)]
pub extern "C" fn local_east_meters(origin_lat: f64, origin_lon: f64, lat: f64, lon: f64) -> f64 {
    if !origin_lat.is_finite() || !origin_lon.is_finite() || !lat.is_finite() || !lon.is_finite()
        || origin_lat.abs() > 90.0 || lat.abs() > 90.0
        || origin_lon.abs() > 180.0 || lon.abs() > 180.0 {
        return f64::NAN;
    }
    let radians = std::f64::consts::PI / 180.0;
    (lon - origin_lon) * radians * (origin_lat * radians).cos() * EARTH_MEAN_RADIUS_M
}

/// Local north offset in metres using a small-area equirectangular projection.
#[unsafe(no_mangle)]
pub extern "C" fn local_north_meters(origin_lat: f64, origin_lon: f64, lat: f64) -> f64 {
    if !origin_lat.is_finite() || !origin_lon.is_finite() || !lat.is_finite()
        || origin_lat.abs() > 90.0 || lat.abs() > 90.0 || origin_lon.abs() > 180.0 {
        return f64::NAN;
    }
    (lat - origin_lat) * std::f64::consts::PI / 180.0 * EARTH_MEAN_RADIUS_M
}

/// Signed tile coordinate for local-metre or projected coordinates.
#[unsafe(no_mangle)]
pub extern "C" fn tile_index(coordinate: f64, tile_size: f64) -> i32 {
    if !coordinate.is_finite() || !tile_size.is_finite() || tile_size <= 0.0 {
        return i32::MIN;
    }
    (coordinate / tile_size).floor().clamp(i32::MIN as f64 + 1.0, i32::MAX as f64) as i32
}

/// Geometry detail tier: 0 is highest detail, 3 is far-field.
#[unsafe(no_mangle)]
pub extern "C" fn lod_level(distance: f64) -> u32 {
    if !distance.is_finite() || distance < 0.0 { return 3; }
    if distance < 80.0 { 0 } else if distance < 220.0 { 1 } else if distance < 600.0 { 2 } else { 3 }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn terrain_is_repeatable_and_seeded() {
        assert!((terrain_height(120.0, 340.0, 7) - terrain_height(120.0, 340.0, 7)).abs() < 1e-12);
        assert_ne!(terrain_height(120.0, 340.0, 7), terrain_height(120.0, 340.0, 8));
    }

    #[test]
    fn geodesic_distance_is_symmetric_and_zero_at_same_point() {
        assert!(distance_meters(-17.8, 31.0, -17.8, 31.0).abs() < 1e-12);
        let forward = distance_meters(-17.8, 31.0, -18.0, 32.0);
        let reverse = distance_meters(-18.0, 32.0, -17.8, 31.0);
        assert!((forward - reverse).abs() < 0.0001);
        assert!(forward > 0.0);
    }

    #[test]
    fn local_projection_is_zero_at_origin_and_has_expected_direction() {
        assert!(local_east_meters(-17.827, 31.045, -17.827, 31.045).abs() < 1e-9);
        assert!(local_north_meters(-17.827, 31.045, -17.827).abs() < 1e-9);
        assert!(local_east_meters(-17.827, 31.045, -17.827, 31.046) > 0.0);
        assert!(local_north_meters(-17.827, 31.045, -17.826) > 0.0);
    }

    #[test]
    fn tile_index_handles_negative_coordinates() {
        assert_eq!(tile_index(-0.1, 100.0), -1);
        assert_eq!(tile_index(100.0, 100.0), 1);
        assert_eq!(tile_index(1.0, 0.0), i32::MIN);
    }

    #[test]
    fn lod_thresholds_are_monotonic() {
        assert_eq!(lod_level(10.0), 0);
        assert_eq!(lod_level(100.0), 1);
        assert_eq!(lod_level(300.0), 2);
        assert_eq!(lod_level(900.0), 3);
    }
}
