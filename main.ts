/*
 * Portfolio behaviour: mobile menu, contact pop-up, 3D gaming PC, hero 3D scene.
 * Everything else on the page is plain HTML and CSS.
 */

import { setupHero3D, setupTilt } from './hero3d.js';
import { setupGame } from './game.js';
import { setupCursor, setupEditor, setupMotion, setupReveal, setupSpotlight, setupTimeline } from './effects.js';
import { setupStorm } from './storm/setup.js';
import { setupPC } from './pc3d.js';

/* ---------- mobile menu ---------- */
function setupMenu(): void {
    const button = document.querySelector<HTMLButtonElement>('#menu-button');
    const nav = document.querySelector<HTMLElement>('#nav');
    const header = document.querySelector<HTMLElement>('.site-header');
    if (!button || !nav) return;

    const setOpen = (open: boolean): void => {
        nav.classList.toggle('open', open);
        button.setAttribute('aria-expanded', String(open));
        button.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };

    button.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
    nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setOpen(false)));
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') setOpen(false);
    });
    document.addEventListener('click', (event) => {
        if (nav.classList.contains('open') && header && event.target instanceof Node && !header.contains(event.target)) {
            setOpen(false);
        }
    });
}

/* ---------- contact pop-up ---------- */
function setupContact(): void {
    const dialog = document.querySelector<HTMLDialogElement>('#contact-dialog');
    if (!dialog) return;

    // The address is assembled here so it is not sitting in the page source for spam bots.
    const email = `${dialog.dataset.emailUser ?? ''}@${dialog.dataset.emailHost ?? ''}`;
    const line = dialog.querySelector<HTMLElement>('#email-line');
    const open = dialog.querySelector<HTMLAnchorElement>('#email-open');
    const copy = dialog.querySelector<HTMLButtonElement>('#email-copy');
    const status = dialog.querySelector<HTMLElement>('#email-status');
    if (line) line.textContent = email;
    if (open) open.href = `mailto:${email}`;

    document.querySelectorAll<HTMLElement>('[data-contact]').forEach((trigger) => {
        trigger.addEventListener('click', (event) => {
            event.preventDefault();
            if (status) status.textContent = '';
            if (typeof dialog.showModal === 'function') dialog.showModal();
            else window.location.href = `mailto:${email}`;
        });
    });

    dialog.querySelector('#dialog-close')?.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => {
        if (event.target === dialog) dialog.close();
    });

    copy?.addEventListener('click', () => {
        const say = (message: string): void => {
            if (status) status.textContent = message;
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(email).then(
                () => say('Email address copied.'),
                () => say('Press and hold the address above to copy it.')
            );
        } else {
            say('Press and hold the address above to copy it.');
        }
    });
}

function init(): void {
    setupMenu();
    setupContact();
    setupPC();
    setupHero3D();
    setupTilt();
    setupReveal();
    setupTimeline();
    setupSpotlight();
    setupCursor();
    setupEditor();
    setupMotion();
    setupGame();
    setupStorm();
}

init();
