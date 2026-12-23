// May a loaded update go in by itself now? idle: seconds since the last key or mouse move on this PC; seen: a window is on the screen; front: he is in it
module.exports = (idle, seen, front) => seen ? idle >= 120 && !(front && idle < 300) : idle >= 20;
