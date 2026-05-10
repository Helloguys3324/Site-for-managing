use std::mem;

#[no_mangle]
pub extern "C" fn alloc(size: usize) -> *mut f64 {
    let mut buf = Vec::<f64>::with_capacity(size);
    buf.resize(size, 0.0);
    let ptr = buf.as_mut_ptr();
    mem::forget(buf);
    ptr
}

#[no_mangle]
pub extern "C" fn dealloc(ptr: *mut f64, size: usize) {
    unsafe {
        let _buf = Vec::from_raw_parts(ptr, size, size);
    }
}

#[no_mangle]
pub extern "C" fn alloc_u32(size: usize) -> *mut u32 {
    let mut buf = Vec::<u32>::with_capacity(size);
    buf.resize(size, 0);
    let ptr = buf.as_mut_ptr();
    mem::forget(buf);
    ptr
}

#[no_mangle]
pub extern "C" fn dealloc_u32(ptr: *mut u32, size: usize) {
    unsafe {
        let _buf = Vec::from_raw_parts(ptr, size, size);
    }
}

#[no_mangle]
pub extern "C" fn calculate_wsm_score(
    scores_ptr: *const f64,
    max_scores_ptr: *const f64,
    weights_ptr: *const f64,
    len: usize,
) -> f64 {
    let scores = unsafe { std::slice::from_raw_parts(scores_ptr, len) };
    let max_scores = unsafe { std::slice::from_raw_parts(max_scores_ptr, len) };
    let weights = unsafe { std::slice::from_raw_parts(weights_ptr, len) };

    let mut total = 0.0;
    for i in 0..len {
        if max_scores[i] == 0.0 {
            return -1.0;
        }
        total += (scores[i] / max_scores[i]) * weights[i];
    }

    (total * 100.0).round()
}

#[no_mangle]
pub extern "C" fn calculate_wsm_scores_batch(
    scores_ptr: *const f64,
    max_scores_ptr: *const f64,
    weights_ptr: *const f64,
    lengths_ptr: *const f64,
    num_offers: usize,
    out_scores_ptr: *mut f64,
) {
    let lengths = unsafe { std::slice::from_raw_parts(lengths_ptr, num_offers) };
    let out_scores = unsafe { std::slice::from_raw_parts_mut(out_scores_ptr, num_offers) };

    let mut current_offset = 0;

    for i in 0..num_offers {
        let len = lengths[i] as usize;

        if len == 0 {
            out_scores[i] = -1.0;
            continue;
        }

        let scores = unsafe { std::slice::from_raw_parts(scores_ptr.add(current_offset), len) };
        let max_scores = unsafe { std::slice::from_raw_parts(max_scores_ptr.add(current_offset), len) };
        let weights = unsafe { std::slice::from_raw_parts(weights_ptr.add(current_offset), len) };

        let mut total = 0.0;
        let mut valid = true;
        for j in 0..len {
            if max_scores[j] == 0.0 {
                valid = false;
                break;
            }
            total += (scores[j] / max_scores[j]) * weights[j];
        }

        if valid {
            out_scores[i] = (total * 100.0).round();
        } else {
            out_scores[i] = -1.0;
        }

        current_offset += len;
    }
}

#[no_mangle]
pub extern "C" fn detect_abnormally_low(
    prices_ptr: *mut f64,
    len: usize,
    threshold_factor: f64,
    out_indices_ptr: *mut u32,
) -> usize {
    if len < 4 {
        return 0;
    }

    let prices = unsafe { std::slice::from_raw_parts(prices_ptr, len) };
    let mut data: Vec<(usize, f64)> = prices.iter().cloned().enumerate().collect();

    let q1_idx = len / 4;
    let q3_idx = (3 * len) / 4;

    let (_, &mut (_, q3), _) = data.select_nth_unstable_by(q3_idx, |a, b| a.1.partial_cmp(&b.1).unwrap_or(std::cmp::Ordering::Equal));

    let q1 = if q1_idx == q3_idx {
        q3
    } else {
        let (_, &mut (_, q1_val), _) = data[0..q3_idx].select_nth_unstable_by(q1_idx, |a, b| a.1.partial_cmp(&b.1).unwrap_or(std::cmp::Ordering::Equal));
        q1_val
    };

    let iqr = q3 - q1;
    let lower_bound = q1 - threshold_factor * iqr;

    let out_indices = unsafe { std::slice::from_raw_parts_mut(out_indices_ptr, len) };
    let mut count = 0;

    for (i, &price) in prices.iter().enumerate() {
        if price < lower_bound {
            out_indices[count] = i as u32;
            count += 1;
        }
    }

    count
}

#[no_mangle]
pub extern "C" fn rank_offers(
    total_scores_ptr: *const f64,
    total_prices_ptr: *const f64,
    submitted_ats_ptr: *const f64,
    len: usize,
    out_indices_ptr: *mut u32,
) {
    let scores = unsafe { std::slice::from_raw_parts(total_scores_ptr, len) };
    let prices = unsafe { std::slice::from_raw_parts(total_prices_ptr, len) };
    let dates = unsafe { std::slice::from_raw_parts(submitted_ats_ptr, len) };

    let mut indices: Vec<usize> = (0..len).collect();

    indices.sort_unstable_by(|&a, &b| {
        if scores[b] != scores[a] {
            return scores[b].partial_cmp(&scores[a]).unwrap_or(std::cmp::Ordering::Equal);
        }
        if prices[a] != prices[b] {
            return prices[a].partial_cmp(&prices[b]).unwrap_or(std::cmp::Ordering::Equal);
        }
        if dates[a] != dates[b] {
            return dates[a].partial_cmp(&dates[b]).unwrap_or(std::cmp::Ordering::Equal);
        }
        a.cmp(&b)
    });

    let out_indices = unsafe { std::slice::from_raw_parts_mut(out_indices_ptr, len) };
    for i in 0..len {
        out_indices[i] = indices[i] as u32;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_calculate_wsm_score() {
        let scores = vec![8.0, 5.0];
        let max_scores = vec![10.0, 5.0];
        let weights = vec![0.5, 0.5];

        let result = calculate_wsm_score(scores.as_ptr(), max_scores.as_ptr(), weights.as_ptr(), 2);
        assert_eq!(result, 90.0);
    }

    #[test]
    fn test_calculate_wsm_scores_batch() {
        let scores = vec![8.0, 5.0, 10.0, 0.0];
        let max_scores = vec![10.0, 5.0, 10.0, 5.0];
        let weights = vec![0.5, 0.5, 0.5, 0.5];
        let lengths = vec![2.0, 2.0];
        let mut out_scores = vec![0.0, 0.0];

        calculate_wsm_scores_batch(
            scores.as_ptr(),
            max_scores.as_ptr(),
            weights.as_ptr(),
            lengths.as_ptr(),
            2,
            out_scores.as_mut_ptr(),
        );

        assert_eq!(out_scores, vec![90.0, 50.0]);
    }

    #[test]
    fn test_calculate_wsm_scores_batch_zero_max_score() {
        let scores = vec![8.0, 5.0, 10.0, 0.0];
        let max_scores = vec![10.0, 0.0, 10.0, 5.0];
        let weights = vec![0.5, 0.5, 0.5, 0.5];
        let lengths = vec![2.0, 2.0];
        let mut out_scores = vec![0.0, 0.0];

        calculate_wsm_scores_batch(
            scores.as_ptr(),
            max_scores.as_ptr(),
            weights.as_ptr(),
            lengths.as_ptr(),
            2,
            out_scores.as_mut_ptr(),
        );

        assert_eq!(out_scores, vec![-1.0, 50.0]);
    }

    #[test]
    fn test_detect_abnormally_low() {
        let mut prices = vec![100.0, 105.0, 110.0, 120.0, 20.0];
        let mut out_indices = vec![0; 5];

        let count = detect_abnormally_low(prices.as_mut_ptr(), 5, 1.5, out_indices.as_mut_ptr());
        assert_eq!(count, 1);
        assert_eq!(out_indices[0], 4);
    }

    #[test]
    fn test_rank_offers() {
        let scores = vec![80.0, 90.0, 90.0];
        let prices = vec![100.0, 150.0, 100.0];
        let dates = vec![1.0, 2.0, 3.0];
        let mut out_indices = vec![0; 3];

        rank_offers(
            scores.as_ptr(),
            prices.as_ptr(),
            dates.as_ptr(),
            3,
            out_indices.as_mut_ptr(),
        );

        assert_eq!(out_indices[0], 2);
        assert_eq!(out_indices[1], 1);
        assert_eq!(out_indices[2], 0);
    }
}
