/* What is going on right now. Anybody may read or change these. */
export const is = {
  clock: 0,      // the night so far, in seconds
  running: true,      // false while midnight holds its breath
  mode: '',      // 'mystery': the robin leads, one stop after the next; 'explore': poke anything, in any order
  hot: '',      // what the pointer is on
  hotRoot: null,
  popId: '',
  popAt: 0,
  follow: null,      // who the camera is keeping up with
  dragged: false,
  secs: 0,      // seconds since beginning
  diving: false,      // on the way to somebody: clicks wait
  birdAt: '',      // the stop the robin is waiting at
  afterClose: null,      // what to do once this card is closed
  quiet: false,      // during the ending: no small talk
  begun: false,      // the title scroll has been put away
};
