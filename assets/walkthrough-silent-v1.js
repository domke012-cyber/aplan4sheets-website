/* v1: silent, self-paced walkthroughs on the shared v3 player. No audio is loaded or requested. */
(function (root) {
  'use strict';
  class SilentDemoPlayer extends root.DemoPlayer {
    constructor(options) {
      super(options);
      if (options.journey) this.journey = options.journey;
    }
    update() {
      super.update();
      if (this.clips.length) return;
      // The shared player words its status for narration; these walkthroughs have none.
      document.querySelectorAll('[data-tour-replay]').forEach(button => { button.hidden = true; });
      if (!this.status) return;
      this.status.textContent = this.finished ? 'Walkthrough complete'
        : this.awaitingNext ? 'Step complete · choose Next step'
        : this.running ? 'Silent walkthrough · ' + (this.autoAdvance ? 'automatic playback' : 'pauses after this step')
        : this.started ? 'Paused · resume when ready'
        : 'Silent walkthrough · read each step at your own pace';
    }
  }
  root.SilentDemoPlayer = SilentDemoPlayer;

  /* draw(index, state) returns the stage markup; state is 'start', 'done' or a step-specific name.
     animate[index]({ stage, player, redraw }) may move a step from 'start' to 'done' with player.wait. */
  root.SilentWalkthrough = {
    create({ data, stageId, draw, animate = {} }) {
      document.body.classList.toggle('embed-mode', new URLSearchParams(location.search).has('embed'));
      const total = data.steps.length;
      const pad = number => String(number).padStart(2, '0');
      const still = () => Boolean(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
      const stage = () => document.getElementById(stageId);
      const paint = (index, state) => { stage().innerHTML = draw(index, state); };
      function lesson(index) {
        const step = data.steps[index];
        document.body.dataset.walkthroughStep = index;
        document.getElementById('lessonCount').textContent = 'STEP ' + pad(index + 1) + ' OF ' + pad(total);
        document.getElementById('lessonHeading').textContent = step.heading;
        document.getElementById('lessonTip').textContent = step.tip;
        document.getElementById('stepRail').innerHTML = data.steps.map((item, i) => `<li${i === index ? ' aria-current="step"' : ''}${i < index ? ' class="sw-completed"' : ''}><span>${i < index ? '✓' : i + 1}</span>${item.name}</li>`).join('');
        const frame = document.querySelector('.browser-frame');
        if (frame) frame.scrollTop = 0;
      }
      const player = new SilentDemoPlayer({
        scenes: data.steps.map(({ name, duration }) => ({ name, duration })),
        captions: data.steps.map(step => step.caption),
        journey: data.journey,
        actions: data.steps.map((_, index) => async () => {
          const moving = Boolean(animate[index]) && !still();
          lesson(index);
          paint(index, moving ? 'start' : 'done');
          if (!moving) return;
          await animate[index]({ stage: stage(), player, redraw: state => paint(index, state) });
          paint(index, 'done');
        }),
        reset: () => { lesson(0); paint(0, animate[0] && !still() ? 'start' : 'done'); }
      });
      return player;
    }
  };
})(window);
