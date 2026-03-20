"use client";

import React, { useRef, useEffect, useState } from 'react';
import {
    Bold,
    Italic,
    List,
    Heading1,
    Heading2,
    Heading3,
    Heading4,
    Type,
    RotateCcw
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface RichTextEditorProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    className?: string;
    id?: string; // Add an ID to uniquely identify drafts (e.g., event ID or 'new')
}

export default function RichTextEditor({ value, onChange, placeholder, className, id = 'new' }: RichTextEditorProps) {
    const editorRef = useRef<HTMLDivElement>(null);
    const lastValueRef = useRef(value);
    const [activeFormats, setActiveFormats] = useState<string[]>([]);
    const [isInList, setIsInList] = useState(false);
    const hasInitializedRef = useRef(false);

    const updateActiveFormats = () => {

        if (!editorRef.current) return;
        const formats: string[] = [];
        let inList = false;
        
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0) {
            let node = selection.getRangeAt(0).startContainer as Node | null;
            // Always crawl up to the editable div
            while (node && node !== editorRef.current) {
                const nodeName = node.nodeName.toUpperCase();
                
                // Inline styles
                if (nodeName === 'B' || nodeName === 'STRONG' || (node instanceof HTMLElement && node.style.fontWeight === 'bold')) formats.push('bold');
                if (nodeName === 'I' || nodeName === 'EM' || (node instanceof HTMLElement && node.style.fontStyle === 'italic')) formats.push('italic');
                
                // Block styles - only take the first one found (the most specific)
                if (!inList && (nodeName === 'LI' || nodeName === 'UL' || nodeName === 'OL')) {
                    formats.push('list');
                    inList = true;
                }
                
                // Only add block tags if we haven't found one yet (mutually exclusive)
                const blockTags = ['H2', 'H3', 'H4', 'H5', 'P'];
                if (!inList && blockTags.includes(nodeName)) {
                    const formatKey = nodeName.toLowerCase();
                    if (!formats.some(f => blockTags.map(t => t.toLowerCase()).includes(f))) {
                        formats.push(formatKey);
                    }
                }
                
                node = node.parentNode;
            }
        }

        // If no block style is detected yet but we're not in a list, default visually to paragraph
        const currentBlocks = ['h2', 'h3', 'h4', 'h5', 'p', 'list'];
        if (!formats.some(f => currentBlocks.includes(f))) {
            formats.push('p');
        }
        
        setActiveFormats(Array.from(new Set(formats)));
        setIsInList(inList);
    };





    // Initial focus setup to ensure browser handles block-level correctly 
    useEffect(() => {
        if (editorRef.current && editorRef.current.innerHTML === '') {
            // No forced execCommand here, we rely on handleInput and browser defaults
        }
    }, []);


    // Synchronize editor content with value prop when value changes externally
    useEffect(() => {
        if (!editorRef.current) return;
        
        // If the value is the same as what we have, do nothing
        if (value === editorRef.current.innerHTML || value === lastValueRef.current) return;

        // CRITICAL FIX: If the parent sends an empty value (""), but we already have content (from typing),
        // we should ignore this empty value UNLESS we are in an explicitly 'clean' state.
        // This prevents the parent's initial reset("") from wiping our active content on re-render.
        if (value === "" && editorRef.current.innerHTML !== "" && editorRef.current.innerHTML !== '<p><br></p>') {
            if (!hasInitializedRef.current) return; 
        }

        editorRef.current.innerHTML = value || '';
        lastValueRef.current = value;
        updateActiveFormats();
    }, [value]);

    // Initialization
    useEffect(() => {
        if (!editorRef.current || hasInitializedRef.current) return;

        editorRef.current.innerHTML = value || '';
        lastValueRef.current = value;
        hasInitializedRef.current = true;
        updateActiveFormats();
    }, [id, value]);

    const isEffectivelyEmpty = (html: string) => {
        const trimmed = html.trim();
        return !trimmed || trimmed === '<br>' || trimmed === '<p><br></p>' || trimmed === '<div><br></div>';
    };

    const handleInput = () => {
        if (editorRef.current) {
            let content = editorRef.current.innerHTML;
            
            // If the content is effectively empty (e.g., just an empty paragraph), 
            // clear it to an empty string so the CSS placeholder can show.
            if (isEffectivelyEmpty(content)) {
                content = '';
                // Don't force innerHTML = '' here to avoid cursor issues while typing, 
                // but send '' to the parent.
            }

            lastValueRef.current = content;
            onChange(content);
            updateActiveFormats();
        }
    };

    const handleBlur = () => {
        if (editorRef.current && isEffectivelyEmpty(editorRef.current.innerHTML)) {
            editorRef.current.innerHTML = '';
        }
        // Final sync on blur to ensure everything is captured
        handleInput();
    };


    const handlePaste = (e: React.ClipboardEvent) => {
        e.preventDefault();
        const html = e.clipboardData.getData('text/html');
        const text = e.clipboardData.getData('text/plain');

        let cleanHtml = '';

        if (html) {
            const parser = new DOMParser();
            const doc = parser.parseFromString(html, 'text/html');
            
            const cleanNode = (node: Node): string => {
                if (node.nodeType === Node.TEXT_NODE) {
                    const textContent = node.textContent?.trim();
                    // If it's just whitespace and has a sibling, we can skip it
                    if (!textContent && (node.nextSibling || node.previousSibling)) return '';
                    return node.textContent || '';
                }

                if (node.nodeType !== Node.ELEMENT_NODE) return '';

                const el = node as HTMLElement;
                const tag = el.tagName.toLowerCase();
                const children = Array.from(el.childNodes).map(cleanNode).join('').trim();

                // Map tags to our supported set
                if (tag === 'h1') return `<h2>${children}</h2>`;
                if (tag === 'h2') return `<h3>${children}</h3>`;
                if (tag === 'h3') return `<h4>${children}</h4>`;
                if (['h4', 'h5', 'h6'].includes(tag)) return `<h5>${children}</h5>`;
                if (['strong', 'b'].includes(tag)) return children ? `<strong>${children}</strong>` : '';
                if (['em', 'i'].includes(tag)) return children ? `<em>${children}</em>` : '';
                if (tag === 'ul' || tag === 'ol') return children ? `<ul>${children}</ul>` : '';
                if (tag === 'li') return children ? `<li>${children}</li>` : '';
                if (tag === 'p' || tag === 'div' || tag === 'br') {
                    return children ? `<p>${children}</p>` : '';
                }

                return children;
            };

            cleanHtml = Array.from(doc.body.childNodes)
                .map(cleanNode)
                .filter(Boolean)
                .join('')
                .trim();
        } else {
            // Fallback to plain text wrapped in paragraphs
            cleanHtml = text.split('\n')
                .map(line => line.trim())
                .filter(Boolean)
                .map(line => `<p>${line}</p>`)
                .join('');
        }

        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0) {
            const range = selection.getRangeAt(0);
            range.deleteContents();
            
            const fragment = range.createContextualFragment(cleanHtml);
            
            // Aggressively clean the fragment nodes before insertion
            const isNodeEmpty = (node: Node): boolean => {
                const textContent = node.textContent?.trim();
                const hasVisibleChildren = Array.from(node.childNodes).some(n => !isNodeEmpty(n));
                return !textContent && !hasVisibleChildren && !['BR', 'IMG', 'HR'].includes(node.nodeName);
            };

            // Remove empty nodes from start
            while (fragment.firstChild && isNodeEmpty(fragment.firstChild)) {
                fragment.removeChild(fragment.firstChild);
            }
            // Remove empty nodes from end
            while (fragment.lastChild && isNodeEmpty(fragment.lastChild)) {
                fragment.removeChild(fragment.lastChild);
            }
            
            const lastNode = fragment.lastChild;
            range.insertNode(fragment);
            if (lastNode) {
                range.setStartAfter(lastNode);
            }
            range.collapse(true);
            selection.removeAllRanges();
            selection.addRange(range);
        }

        handleInput();
    };



    // Helper to find the closest block element (P, Hx, LI)
    const getClosestBlock = (node: Node | null, editor: HTMLDivElement): HTMLElement | null => {
        while (node && node !== editor && !['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI'].includes(node.nodeName)) {
            node = node.parentNode;
        }
        return node === editor ? null : (node as HTMLElement);
    };

    // Helper to find the closest list item (LI)
    const getClosestListItem = (node: Node | null, editor: HTMLDivElement): HTMLElement | null => {
        while (node && node !== editor && node.nodeName !== 'LI') {
            node = node.parentNode;
        }
        return node === editor ? null : (node as HTMLElement);
    };

    // Helper to find the closest inline element (STRONG, EM)
    const getClosestInline = (node: Node | null, editor: HTMLDivElement, tag: string): HTMLElement | null => {
        while (node && node !== editor && node.nodeName !== tag) {
            node = node.parentNode;
        }
        return node === editor ? null : (node as HTMLElement);
    };

    const toggleBlock = (range: Range, editor: HTMLDivElement, targetTag: string) => {
        const block = getClosestBlock(range.commonAncestorContainer, editor);
        const newElement = document.createElement(targetTag);

        if (block) {
            newElement.innerHTML = block.innerHTML;
            block.parentNode?.replaceChild(newElement, block);
        } else {
            const contents = range.extractContents();
            if (contents.textContent?.trim() === '') {
                newElement.appendChild(document.createElement('br'));
            } else {
                newElement.appendChild(contents);
            }
            range.insertNode(newElement);
        }
        
        // Re-calibrate the range to the new element
        range.selectNodeContents(newElement);
        range.collapse(false);
    };


    const toggleInline = (range: Range, editor: HTMLDivElement, tag: string) => {
        if (range.collapsed) return;

        const commonAncestor = range.commonAncestorContainer;
        const existingInline = getClosestInline(commonAncestor, editor, tag);

        if (existingInline) {
            const parent = existingInline.parentNode;
            if (parent) {
                const fragment = document.createDocumentFragment();
                while (existingInline.firstChild) {
                    fragment.appendChild(existingInline.firstChild);
                }
                parent.replaceChild(fragment, existingInline);
            }
        } else {
            const element = document.createElement(tag);
            element.appendChild(range.extractContents());
            range.insertNode(element);
            
            // Re-calibrate range to the new element
            range.selectNodeContents(element);
        }
    };


    const toggleList = (range: Range, editor: HTMLDivElement, listType: 'UL' | 'OL') => {
        const listItem = getClosestListItem(range.commonAncestorContainer, editor);
        const block = getClosestBlock(range.commonAncestorContainer, editor);

        if (listItem) {
            const p = document.createElement('p');
            p.innerHTML = listItem.innerHTML;
            const parent = listItem.parentNode;
            parent?.replaceChild(p, listItem);
            if (parent && parent.childNodes.length === 0) {
                parent.parentNode?.removeChild(parent);
            }
            range.selectNodeContents(p);
        } else if (block) {
            const list = document.createElement(listType);
            const li = document.createElement('li');
            li.innerHTML = block.innerHTML;
            list.appendChild(li);
            block.parentNode?.replaceChild(list, block);
            range.selectNodeContents(li);
        } else {
            const list = document.createElement(listType);
            const li = document.createElement('li');
            li.appendChild(range.extractContents());
            list.appendChild(li);
            range.insertNode(list);
            range.selectNodeContents(li);
        }
        range.collapse(false);
    };



    const execCommand = (command: string, value: string | undefined = undefined) => {
        const selection = window.getSelection();
        if (!selection || selection.rangeCount === 0 || !editorRef.current) return;

        const range = selection.getRangeAt(0);

        if (command === 'formatBlock') {
            const targetTag = (value || 'p').toUpperCase();
            toggleBlock(range, editorRef.current, targetTag);
        } 
        else if (command === 'bold') {
            toggleInline(range, editorRef.current, 'STRONG');
        }
        else if (command === 'italic') {
            toggleInline(range, editorRef.current, 'EM');
        }
        else if (command === 'insertUnorderedList') {
            toggleList(range, editorRef.current, 'UL');
        }
        else if (command === 'insertOrderedList') {
            toggleList(range, editorRef.current, 'OL');
        }
        else {
            console.warn(`Command '${command}' not implemented with Range API.`);
        }


        // Re-select the range after manipulation to ensure cursor position is maintained
        selection.removeAllRanges();
        selection.addRange(range);

        handleInput();
        // Give focus back to editor if it was lost
        if (editorRef.current && document.activeElement !== editorRef.current) {
            editorRef.current.focus();
        }
    };

    const ToolbarButton = ({
        onClick,
        icon: Icon,
        label,
        active = false,
        disabled = false
    }: {
        onClick: () => void,
        icon: any,
        label: string,
        active?: boolean,
        disabled?: boolean
    }) => (
        <button
            type="button"
            disabled={disabled}
            onMouseDown={(e) => {
                if (disabled) return;
                e.preventDefault(); // Prevent losing focus from editor
                onClick();
            }}
            className={cn(
                "p-2 rounded-lg transition-all duration-200 group relative",
                active 
                    ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" 
                    : "text-gray-400 hover:text-white hover:bg-neutral-800 border border-transparent",
                disabled && "opacity-20 cursor-not-allowed grayscale"
            )}
            title={disabled ? `${label} (Not available here)` : label}
        >

            <Icon size={16} />
        </button>
    );

    return (
        <div className={cn("w-full border border-neutral-800 bg-neutral-900/50 rounded-2xl overflow-hidden focus-within:border-emerald-500/50 transition-all", className)}>
            {/* Toolbar */}
            <div className="flex items-center gap-1 p-2 rounded-t-2xl border-b border-neutral-800 bg-black/20 backdrop-blur-sm">
                <ToolbarButton
                    onClick={() => execCommand('formatBlock', 'p')}
                    icon={Type}
                    label="Paragraph"
                    active={activeFormats.includes('p')}
                    disabled={isInList}
                />
                <div className="w-px h-4 bg-neutral-800 mx-1" />
                <ToolbarButton
                    onClick={() => execCommand('formatBlock', 'h2')}
                    icon={Heading1}
                    label="Heading 1 (H2)"
                    active={activeFormats.includes('h2')}
                    disabled={isInList}
                />
                <ToolbarButton
                    onClick={() => execCommand('formatBlock', 'h3')}
                    icon={Heading2}
                    label="Heading 2 (H3)"
                    active={activeFormats.includes('h3')}
                    disabled={isInList}
                />
                <ToolbarButton
                    onClick={() => execCommand('formatBlock', 'h4')}
                    icon={Heading3}
                    label="Heading 3 (H4)"
                    active={activeFormats.includes('h4')}
                    disabled={isInList}
                />
                <ToolbarButton
                    onClick={() => execCommand('formatBlock', 'h5')}
                    icon={Heading4}
                    label="Heading 4 (H5)"
                    active={activeFormats.includes('h5')}
                    disabled={isInList}
                />
                <div className="w-px h-4 bg-neutral-800 mx-1" />

                <ToolbarButton
                    onClick={() => execCommand('bold')}
                    icon={Bold}
                    label="Bold"
                    active={activeFormats.includes('bold')}
                    disabled={activeFormats.some(f => ['h2', 'h3', 'h4', 'h5'].includes(f))}
                />
                <ToolbarButton
                    onClick={() => execCommand('italic')}
                    icon={Italic}
                    label="Italic"
                    active={activeFormats.includes('italic')}
                />
                <div className="w-px h-4 bg-neutral-800 mx-1" />
                <ToolbarButton
                    onClick={() => execCommand('insertUnorderedList')}
                    icon={List}
                    label="Bullet List"
                    active={activeFormats.includes('list')}
                />

                <div className="flex-1" />
                <ToolbarButton
                    onClick={() => {
                        if (editorRef.current) {
                            editorRef.current.innerHTML = '';
                            lastValueRef.current = '';
                            onChange('');
                            updateActiveFormats();
                        }
                    }}

                    icon={RotateCcw}
                    label="Reset"
                />
            </div>

            {/* Editor Area */}
            <div
                ref={editorRef}
                contentEditable
                onInput={handleInput}
                onBlur={handleBlur}
                onPaste={handlePaste}
                onMouseUp={updateActiveFormats}
                onKeyUp={updateActiveFormats}
                className="p-6 min-h-[200px] outline-none text-gray-300 leading-relaxed prose prose-invert prose-emerald max-w-none"
                data-placeholder={placeholder}
            />






            <style jsx global>{`
                [contenteditable]:empty:before {
                    content: attr(data-placeholder);
                    color: #4b5563; /* text-gray-600 */
                    cursor: text;
                }

                .prose h2 { font-weight: 900; letter-spacing: -0.05em; font-size: 1.875rem; margin-top: 1.5rem; margin-bottom: 0.75rem; color: #fff; }
                .prose h3 { font-weight: 800; letter-spacing: -0.025em; font-size: 1.5rem; margin-top: 1.25rem; margin-bottom: 0.5rem; color: #fff; }
                .prose h4 { font-weight: 700; letter-spacing: -0.0125em; font-size: 1.25rem; margin-top: 1rem; margin-bottom: 0.4rem; color: #fff; }
                .prose h5 { font-weight: 600; font-size: 1.125rem; margin-top: 0.75rem; margin-bottom: 0.25rem; color: #fff; }
                .prose p { margin-bottom: 1rem; color: rgb(209 213 219); }
                .prose ul { list-style-type: disc; padding-left: 1.25rem; margin-bottom: 1rem; }


                .prose li { margin-bottom: 0.25rem; }
            `}</style>
        </div>
    );
}
