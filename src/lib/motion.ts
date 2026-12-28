// Movement that is started from code rather than CSS. base.css already stops
// CSS animations for people who asked their computer for less motion; these do
// the same for Svelte's own animations and for scrolling.
import { prefersReducedMotion } from 'svelte/motion';

export const duration = (ms: number) => (prefersReducedMotion.current ? 0 : ms);
export const scrollBehavior = (): ScrollBehavior =>
	prefersReducedMotion.current ? 'instant' : 'smooth';
