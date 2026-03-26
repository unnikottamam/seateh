"use client";

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
    Bold, Italic, List,
    Heading1, Heading2, Heading3, Heading4,
    Type, RotateCcw,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import TurndownService from 'turndown';
import { marked } from 'marked';
import DOMPurify from 'dompurify';

// ── Singletons ────────────────────────────────────────────────────────────────

const turndown = new TurndownService({
    headingStyle: 'atx',
    bulletListMarker: '-',
    strongDelimiter: '**',
    emDelimiter: '*',
});
turndown.addRule('strip-media', {
    filter: ['img', 'video', 'audio', 'iframe', 'script', 'style'],
    replacement: () => '',
});

marked.setOptions({ gfm: true, breaks: true });

const PASTE_ALLOWED_TAGS = ['p', 'br', 'strong', 'em', 'b', 'i', 'ul', 'ol', 'li', 'h2', 'h3', 'h4', 'h5'];

function mdToHtml(md: string): string {
    if (!md) return '';
    return DOMPurify.sanitize(marked.parse(md) as string);
}

function isEffectivelyEmpty(html: string): boolean {
    const t = html.trim();
    return !t || t === '<br>' || t === '<p><br></p>' || t === '<div><br></div>';
}

// ── Component ─────────────────────────────────────────────────────────────────

interface RichTextEditorProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    className?: string;
    id?: string;
}

export default function RichTextEditor({
    value,
    onChange,
    placeholder,
    className,
}: RichTextEditorProps) {
    const editorRef = useRef<HTMLDivElement>(null);

    /**
     * Tracks the last markdown string THIS editor emitted via onChange.
     * When the parent re-renders with that same value, we skip the
     * innerHTML sync — avoiding the cursor-reset bug where typing "Test"
     * produced "estT" because every keystroke rewrote the DOM.
     */
    const lastEmittedRef = useRef<string>(value ?? '');

    const [activeFormats, setActiveFormats] = useState<string[]>([]);
    const [isInList, setIsInList] = useState(false);

    // ── Initial render & external value changes ───────────────────────────────

    useEffect(() => {
        if (!editorRef.current) return;

        // This value was emitted by us — DOM already has the right content,
        // do NOT touch innerHTML or the cursor will jump.
        if (value === lastEmittedRef.current) return;

        lastEmittedRef.current = value ?? '';
        editorRef.current.innerHTML = mdToHtml(value ?? '');
        detectFormats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value]);

    // ── Format detection ──────────────────────────────────────────────────────

    const detectFormats = useCallback(() => {
        if (!editorRef.current) return;
        const formats: string[] = [];
        let inList = false;
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0) {
            let node: Node | null = sel.getRangeAt(0).startContainer;
            while (node && node !== editorRef.current) {
                const name = node.nodeName.toUpperCase();
                if (name === 'STRONG' || name === 'B') formats.push('bold');
                if (name === 'EM' || name === 'I') formats.push('italic');
                if (!inList && (name === 'LI' || name === 'UL' || name === 'OL')) {
                    formats.push('list');
                    inList = true;
                }
                const BLOCKS = ['H2', 'H3', 'H4', 'H5', 'P'];
                if (!inList && BLOCKS.includes(name)) {
                    const key = name.toLowerCase();
                    if (!formats.some(f => BLOCKS.map(b => b.toLowerCase()).includes(f))) {
                        formats.push(key);
                    }
                }
                node = node.parentNode;
            }
        }
        if (!formats.some(f => ['h2', 'h3', 'h4', 'h5', 'p', 'list'].includes(f))) {
            formats.push('p');
        }
        setActiveFormats(Array.from(new Set(formats)));
        setIsInList(inList);
    }, []);

    // ── Emit change ───────────────────────────────────────────────────────────

    const emitChange = useCallback(() => {
        if (!editorRef.current) return;
        const html = editorRef.current.innerHTML;
        const md = isEffectivelyEmpty(html) ? '' : turndown.turndown(html);
        lastEmittedRef.current = md;
        onChange(md);
        detectFormats();
    }, [onChange, detectFormats]);

    // ── Paste ─────────────────────────────────────────────────────────────────

    const handlePaste = useCallback((e: React.ClipboardEvent) => {
        e.preventDefault();
        const html = e.clipboardData.getData('text/html');
        const text = e.clipboardData.getData('text/plain');

        const clean = html
            ? DOMPurify.sanitize(html, { ALLOWED_TAGS: PASTE_ALLOWED_TAGS })
            : text.split('\n').filter(Boolean).map(l => `<p>${l}</p>`).join('');

        const sel = window.getSelection();
        if (!sel || sel.rangeCount === 0) return;
        const range = sel.getRangeAt(0);
        range.deleteContents();
        const frag = range.createContextualFragment(clean);
        const lastNode = frag.lastChild;
        range.insertNode(frag);
        if (lastNode) {
            range.setStartAfter(lastNode);
            range.collapse(true);
            sel.removeAllRanges();
            sel.addRange(range);
        }
        emitChange();
    }, [emitChange]);

    // ── Formatting helpers ────────────────────────────────────────────────────

    const closest = useCallback((node: Node | null, tags: string[]): HTMLElement | null => {
        while (node && node !== editorRef.current) {
            if (tags.includes(node.nodeName.toUpperCase())) return node as HTMLElement;
            node = node.parentNode;
        }
        return null;
    }, []);

    const execCmd = useCallback((command: string, arg?: string) => {
        const sel = window.getSelection();
        if (!sel || sel.rangeCount === 0 || !editorRef.current) return;
        const range = sel.getRangeAt(0);
        const editor = editorRef.current;

        if (command === 'formatBlock') {
            const tag = (arg || 'p').toUpperCase();
            const block = closest(range.commonAncestorContainer, ['P', 'H2', 'H3', 'H4', 'H5', 'LI']);
            const el = document.createElement(tag);
            if (block) {
                el.innerHTML = block.innerHTML;
                block.parentNode?.replaceChild(el, block);
            } else {
                const contents = range.extractContents();
                el.appendChild(contents.textContent?.trim() ? contents : document.createElement('br'));
                range.insertNode(el);
            }
            range.selectNodeContents(el);
            range.collapse(false);

        } else if (command === 'bold' || command === 'italic') {
            const tag = command === 'bold' ? 'STRONG' : 'EM';
            const existing = closest(range.commonAncestorContainer, [tag]);
            if (existing) {
                const frag = document.createDocumentFragment();
                while (existing.firstChild) frag.appendChild(existing.firstChild);
                existing.parentNode?.replaceChild(frag, existing);
            } else if (!range.collapsed) {
                const el = document.createElement(tag);
                el.appendChild(range.extractContents());
                range.insertNode(el);
                range.selectNodeContents(el);
            }

        } else if (command === 'insertUnorderedList') {
            const li = closest(range.commonAncestorContainer, ['LI']);
            const block = closest(range.commonAncestorContainer, ['P', 'H2', 'H3', 'H4', 'H5']);
            if (li) {
                // Toggle off: convert LI back to P
                const p = document.createElement('p');
                p.innerHTML = li.innerHTML;
                const parent = li.parentNode!;
                parent.replaceChild(p, li);
                if (!parent.hasChildNodes()) parent.parentNode?.removeChild(parent);
                range.selectNodeContents(p);
            } else {
                const ul = document.createElement('ul');
                const newLi = document.createElement('li');
                newLi.innerHTML = block ? block.innerHTML : '';
                ul.appendChild(newLi);
                if (block) block.parentNode?.replaceChild(ul, block);
                else range.insertNode(ul);
                range.selectNodeContents(newLi);
            }
            range.collapse(false);
        }

        sel.removeAllRanges();
        sel.addRange(range);
        editor.focus();
        emitChange();
    }, [closest, emitChange]);

    // ── Toolbar button ────────────────────────────────────────────────────────

    const ToolbarButton = ({
        onClick, icon: Icon, label, active = false, disabled = false,
    }: {
        onClick: () => void; icon: React.ElementType; label: string; active?: boolean; disabled?: boolean;
    }) => (
        <button
            type="button"
            disabled={disabled}
            onMouseDown={e => { if (!disabled) { e.preventDefault(); onClick(); } }}
            title={label}
            className={cn(
                'p-2 rounded-lg transition-all',
                active
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : 'text-gray-400 hover:text-white hover:bg-neutral-800 border border-transparent',
                disabled && 'opacity-20 cursor-not-allowed',
            )}
        >
            <Icon size={16} />
        </button>
    );

    // ── Render ────────────────────────────────────────────────────────────────

    const headingDisabled = isInList;
    const boldDisabled = activeFormats.some(f => ['h2', 'h3', 'h4', 'h5'].includes(f));

    return (
        <div className={cn(
            'w-full border border-neutral-800 bg-neutral-900/50 rounded-2xl overflow-hidden focus-within:border-emerald-500/50 transition-all',
            className,
        )}>
            {/* Toolbar */}
            <div className="flex items-center gap-1 p-2 border-b border-neutral-800 bg-black/20">
                <ToolbarButton onClick={() => execCmd('formatBlock', 'p')}  icon={Type}     label="Paragraph" active={activeFormats.includes('p')}    disabled={headingDisabled} />
                <div className="w-px h-4 bg-neutral-800 mx-1" />
                <ToolbarButton onClick={() => execCmd('formatBlock', 'h2')} icon={Heading1} label="Heading 1" active={activeFormats.includes('h2')}   disabled={headingDisabled} />
                <ToolbarButton onClick={() => execCmd('formatBlock', 'h3')} icon={Heading2} label="Heading 2" active={activeFormats.includes('h3')}   disabled={headingDisabled} />
                <ToolbarButton onClick={() => execCmd('formatBlock', 'h4')} icon={Heading3} label="Heading 3" active={activeFormats.includes('h4')}   disabled={headingDisabled} />
                <ToolbarButton onClick={() => execCmd('formatBlock', 'h5')} icon={Heading4} label="Heading 4" active={activeFormats.includes('h5')}   disabled={headingDisabled} />
                <div className="w-px h-4 bg-neutral-800 mx-1" />
                <ToolbarButton onClick={() => execCmd('bold')}              icon={Bold}     label="Bold"      active={activeFormats.includes('bold')}  disabled={boldDisabled} />
                <ToolbarButton onClick={() => execCmd('italic')}            icon={Italic}   label="Italic"    active={activeFormats.includes('italic')} />
                <div className="w-px h-4 bg-neutral-800 mx-1" />
                <ToolbarButton onClick={() => execCmd('insertUnorderedList')} icon={List}   label="Bullet List" active={activeFormats.includes('list')} />
                <div className="flex-1" />
                <ToolbarButton
                    onClick={() => {
                        if (editorRef.current) {
                            editorRef.current.innerHTML = '';
                            lastEmittedRef.current = '';
                            onChange('');
                            detectFormats();
                        }
                    }}
                    icon={RotateCcw}
                    label="Clear"
                />
            </div>

            {/* Editor area */}
            <div
                ref={editorRef}
                contentEditable
                suppressContentEditableWarning
                onInput={emitChange}
                onBlur={() => {
                    if (editorRef.current && isEffectivelyEmpty(editorRef.current.innerHTML)) {
                        editorRef.current.innerHTML = '';
                    }
                    emitChange();
                }}
                onPaste={handlePaste}
                onMouseUp={detectFormats}
                onKeyUp={detectFormats}
                data-placeholder={placeholder}
                className="p-6 min-h-[200px] outline-none text-gray-300 leading-relaxed prose prose-invert prose-emerald max-w-none"
            />

            <style jsx global>{`
                [contenteditable]:empty:before {
                    content: attr(data-placeholder);
                    color: #4b5563;
                    cursor: text;
                }
                .prose h2 { font-weight: 900; letter-spacing: -0.05em; font-size: 1.875rem; margin-top: 1.5rem; margin-bottom: 0.75rem; color: #fff; }
                .prose h3 { font-weight: 800; letter-spacing: -0.025em; font-size: 1.5rem; margin-top: 1.25rem; margin-bottom: 0.5rem; color: #fff; }
                .prose h4 { font-weight: 700; letter-spacing: -0.0125em; font-size: 1.25rem; margin-top: 1rem; margin-bottom: 0.4rem; color: #fff; }
                .prose h5 { font-weight: 600; font-size: 1.125rem; margin-top: 0.75rem; margin-bottom: 0.25rem; color: #fff; }
                .prose p  { margin-bottom: 1rem; color: rgb(209 213 219); }
                .prose ul { list-style-type: disc; padding-left: 1.25rem; margin-bottom: 1rem; }
                .prose li { margin-bottom: 0.25rem; }
            `}</style>
        </div>
    );
}
