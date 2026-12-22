const v = [-0.86, 0.50, 0.30], l = Math.hypot(...v);
/** Toward the sun: low over the left ridge, a little behind the warrior's shoulder when he faces up the valley. */
export const SUN = v.map((x) => x / l);
