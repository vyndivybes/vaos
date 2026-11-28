import { registry } from './registry.mjs';

const routes = registry.skills.map(({id, trigger, guidance}) => ({
  id, trigger: new RegExp(trigger, 'i'), guidance
}));

export function selectDesignSkills(task) {
  if (typeof task !== 'string') return [];
  const text = task.slice(0, 4000);
  const matches = routes.filter(({trigger, id}) => trigger.test(text)
    && (id !== 'animate' || !/remove (?:unnecessary )?(?:animations?|motion)|reduce motion/i.test(text)));
  return matches.slice(0, 2).map(({id, guidance}) => ({id, guidance}));
}

export function designDraftGuidance(task) {
  const selected = selectDesignSkills(task);
  return selected.length ? [
    'For interface advice, reuse existing components and verify applicable accessibility and responsive states.',
    ...selected.map(({guidance}) => guidance)
  ].join(' ') : '';
}
