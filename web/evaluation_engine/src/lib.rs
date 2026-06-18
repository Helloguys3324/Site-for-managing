use std::mem;

#[no_mangle]
pub extern "C" fn alloc(size: usize) -> *mut f64 {
    let mut buf = Vec::<f64>::with_capacity(size);
    // Initialize the vector to avoid reading uninitialized memory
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
        total += (scores[i] / max_scores[i]) * weights[i];
    }

    (total * 100.0).round() / 100.0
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

    // We expect the total length of scores to be the sum of lengths.
    // However, we just need to iterate using lengths.
    let total_len: usize = lengths.iter().map(|&l| l as usize).sum();
    let scores = unsafe { std::slice::from_raw_parts(scores_ptr, total_len) };
    let max_scores = unsafe { std::slice::from_raw_parts(max_scores_ptr, total_len) };
    let weights = unsafe { std::slice::from_raw_parts(weights_ptr, total_len) };

    let out_scores = unsafe { std::slice::from_raw_parts_mut(out_scores_ptr, num_offers) };

    let mut offset = 0;
    for i in 0..num_offers {
        let len = lengths[i] as usize;
        if len == 0 {
            out_scores[i] = 0.0;
            continue;
        }

        let mut total = 0.0;
        for j in 0..len {
            let idx = offset + j;
            total += (scores[idx] / max_scores[idx]) * weights[idx];
        }

        out_scores[i] = (total * 100.0).round() / 100.0;
        offset += len;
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

    // Use Quickselect (O(N)) instead of sorting (O(N log N))
    // Calculate larger index first to correctly partition
    let (_, &mut q3_tuple, _) = data.select_nth_unstable_by(q3_idx, |a, b| {
        a.1.partial_cmp(&b.1).unwrap_or(std::cmp::Ordering::Equal)
    });
    let q3 = q3_tuple.1;

    let q1 = if q1_idx == q3_idx {
        q3
    } else {
        let (_, &mut q1_tuple, _) = data[0..q3_idx].select_nth_unstable_by(q1_idx, |a, b| {
            a.1.partial_cmp(&b.1).unwrap_or(std::cmp::Ordering::Equal)
        });
        q1_tuple.1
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

    indices.sort_by(|&a, &b| {
        // total_score descending
        if scores[b] != scores[a] {
            return scores[b].partial_cmp(&scores[a]).unwrap_or(std::cmp::Ordering::Equal);
        }
        // total_price ascending
        if prices[a] != prices[b] {
            return prices[a].partial_cmp(&prices[b]).unwrap_or(std::cmp::Ordering::Equal);
        }
        // submitted_at ascending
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
