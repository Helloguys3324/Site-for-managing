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
        total += (scores[i] / max_scores[i]) * weights[i];
    }

    (total * 100.0).round() / 100.0
}

#[no_mangle]
pub extern "C" fn calculate_wsm_scores_batch(
    scores_ptr: *const f64,
    max_scores_ptr: *const f64,
    weights_ptr: *const f64,
    offer_lens_ptr: *const u32,
    num_offers: usize,
    out_scores_ptr: *mut f64,
) {
    let offer_lens = unsafe { std::slice::from_raw_parts(offer_lens_ptr, num_offers) };
    let total_len: usize = offer_lens.iter().map(|&x| x as usize).sum();

    if total_len == 0 {
        return;
    }

    let scores = unsafe { std::slice::from_raw_parts(scores_ptr, total_len) };
    let max_scores = unsafe { std::slice::from_raw_parts(max_scores_ptr, total_len) };
    let weights = unsafe { std::slice::from_raw_parts(weights_ptr, total_len) };
    let out_scores = unsafe { std::slice::from_raw_parts_mut(out_scores_ptr, num_offers) };

    let mut offset = 0;
    for i in 0..num_offers {
        let len = offer_lens[i] as usize;
        if len == 0 {
            out_scores[i] = -1.0;
            continue;
        }
        let mut total = 0.0;
        for j in 0..len {
            total += (scores[offset + j] / max_scores[offset + j]) * weights[offset + j];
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
    let mut cloned_prices: Vec<(usize, f64)> = prices.iter().cloned().enumerate().collect();

    let q1_idx = len / 4;
    let (_, &mut (_, q1), _) = cloned_prices.select_nth_unstable_by(q1_idx, |a, b| a.1.partial_cmp(&b.1).unwrap_or(std::cmp::Ordering::Equal));

    let q3_idx = (3 * len) / 4;
    let (_, &mut (_, q3), _) = cloned_prices.select_nth_unstable_by(q3_idx, |a, b| a.1.partial_cmp(&b.1).unwrap_or(std::cmp::Ordering::Equal));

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
    ref_ranks_ptr: *const f64,
    len: usize,
    out_indices_ptr: *mut u32,
) {
    let scores = unsafe { std::slice::from_raw_parts(total_scores_ptr, len) };
    let prices = unsafe { std::slice::from_raw_parts(total_prices_ptr, len) };
    let dates = unsafe { std::slice::from_raw_parts(submitted_ats_ptr, len) };
    let ref_ranks = unsafe { std::slice::from_raw_parts(ref_ranks_ptr, len) };

    let mut indices: Vec<usize> = (0..len).collect();

    indices.sort_by(|&a, &b| {
        if scores[b] != scores[a] {
            return scores[b].partial_cmp(&scores[a]).unwrap_or(std::cmp::Ordering::Equal);
        }
        if prices[a] != prices[b] {
            return prices[a].partial_cmp(&prices[b]).unwrap_or(std::cmp::Ordering::Equal);
        }
        if dates[a] != dates[b] {
            return dates[a].partial_cmp(&dates[b]).unwrap_or(std::cmp::Ordering::Equal);
        }
        if ref_ranks[a] != ref_ranks[b] {
            return ref_ranks[a].partial_cmp(&ref_ranks[b]).unwrap_or(std::cmp::Ordering::Equal);
        }
        a.cmp(&b)
    });

    let out_indices = unsafe { std::slice::from_raw_parts_mut(out_indices_ptr, len) };
    for i in 0..len {
        out_indices[i] = indices[i] as u32;
    }
}
