"use client"
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FaArrowDown, FaCopy, FaUser, FaUserMd } from 'react-icons/fa';

export interface ChatMessageView {
    id?: string | number;
    senderRole?: string;
    senderName?: string;
    message: string;
    createdAt?: string;
}

interface ChatThreadProps {
    messages: ChatMessageView[];
    /** Sender role whose messages render on the right (the "own"/green side). */
    rightRole: string;
    emptyText?: string;
    className?: string;
}

const dayKey = (value?: string) => {
    const d = value ? new Date(value) : new Date();
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

const formatDayLabel = (value?: string) => {
    const d = value ? new Date(value) : new Date();
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    if (dayKey(value) === dayKey(today.toISOString())) return 'Today';
    if (dayKey(value) === dayKey(yesterday.toISOString())) return 'Yesterday';
    return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
};

const formatTime = (value?: string) => {
    if (!value) return '';
    return new Date(value).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
};

export default function ChatThread({ messages, rightRole, emptyText = 'No messages yet.', className = '' }: ChatThreadProps) {
    const listRef = useRef<HTMLDivElement>(null);
    const atBottomRef = useRef(true);
    const longPressTimer = useRef<number | null>(null);
    const [showJump, setShowJump] = useState(false);
    const [menu, setMenu] = useState<{ x: number; y: number; text: string } | null>(null);

    const scrollToBottom = useCallback((smooth = false) => {
        const el = listRef.current;
        if (!el) return;
        el.scrollTo({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
    }, []);

    const onScroll = () => {
        const el = listRef.current;
        if (!el) return;
        const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        atBottomRef.current = nearBottom;
        setShowJump(!nearBottom);
    };

    useEffect(() => {
        if (atBottomRef.current) scrollToBottom();
    }, [messages, scrollToBottom]);

    useEffect(() => {
        if (!menu) return;
        const close = () => setMenu(null);
        window.addEventListener('click', close);
        window.addEventListener('scroll', close, true);
        window.addEventListener('keydown', close);
        return () => {
            window.removeEventListener('click', close);
            window.removeEventListener('scroll', close, true);
            window.removeEventListener('keydown', close);
        };
    }, [menu]);

    const openMenu = (e: React.MouseEvent, text: string) => {
        e.preventDefault();
        setMenu({ x: e.clientX, y: e.clientY, text });
    };

    const startLongPress = (e: React.TouchEvent, text: string) => {
        const touch = e.touches[0];
        longPressTimer.current = window.setTimeout(() => {
            setMenu({ x: touch.clientX, y: touch.clientY, text });
        }, 500);
    };

    const cancelLongPress = () => {
        if (longPressTimer.current) {
            window.clearTimeout(longPressTimer.current);
            longPressTimer.current = null;
        }
    };

    const copyText = async () => {
        if (!menu) return;
        try {
            await navigator.clipboard.writeText(menu.text);
        } catch {
            /* clipboard may be blocked */
        }
        setMenu(null);
    };

    const renderMessages = () => {
        const nodes: React.ReactNode[] = [];
        let lastDay = '';
        let prevRole = '';

        messages.forEach((msg, index) => {
            const dk = dayKey(msg.createdAt);
            if (dk !== lastDay) {
                nodes.push(
                    <div key={`day-${dk}-${msg.id ?? index}`} className="flex justify-center my-4">
                        <span className="px-3 py-1 rounded-full bg-slate-200/80 text-[11px] font-semibold text-slate-500">
                            {formatDayLabel(msg.createdAt)}
                        </span>
                    </div>
                );
                lastDay = dk;
                prevRole = '';
            }

            const role = msg.senderRole || '';
            const isRight = role === rightRole;
            const isFirstOfGroup = prevRole !== role;
            prevRole = role;

            const radius = isRight
                ? `rounded-2xl ${isFirstOfGroup ? 'rounded-tr-sm' : ''}`
                : `rounded-2xl ${isFirstOfGroup ? 'rounded-tl-sm' : ''}`;

            nodes.push(
                <div
                    key={msg.id ?? `m-${index}`}
                    className={`flex flex-col ${isRight ? 'items-end' : 'items-start'} ${isFirstOfGroup ? 'mt-3' : 'mt-1'}`}
                >
                    {isFirstOfGroup && (
                        <span className="flex items-center gap-1 mb-1 px-1 text-[11px] font-semibold text-slate-500">
                            {isRight ? <FaUser className="text-[9px]" /> : <FaUserMd className="text-[9px]" />}
                            {msg.senderName || (isRight ? rightRole : role) || 'User'}
                        </span>
                    )}
                    <div
                        onContextMenu={(e) => openMenu(e, msg.message)}
                        onTouchStart={(e) => startLongPress(e, msg.message)}
                        onTouchEnd={cancelLongPress}
                        onTouchMove={cancelLongPress}
                        className={`max-w-[85%] md:max-w-[75%] px-3.5 py-2 text-[14px] leading-relaxed shadow-sm whitespace-pre-wrap break-words ${radius} ${
                            isRight ? 'bg-emerald-100 text-emerald-950' : 'bg-slate-100 text-slate-800'
                        }`}
                    >
                        {msg.message}
                        <span className={`block mt-1 text-right text-[11px] ${isRight ? 'text-emerald-700/70' : 'text-slate-400'}`}>
                            {formatTime(msg.createdAt)}
                        </span>
                    </div>
                </div>
            );
        });

        return nodes;
    };

    return (
        <div className={`relative min-h-0 ${className}`}>
            <div
                ref={listRef}
                onScroll={onScroll}
                role="log"
                aria-live="polite"
                aria-label="Chat messages"
                className="h-full overflow-y-auto px-4 py-3"
            >
                {messages.length === 0 ? (
                    <div className="h-full flex items-center justify-center">
                        <p className="text-slate-400 text-xs">{emptyText}</p>
                    </div>
                ) : (
                    renderMessages()
                )}
            </div>

            {showJump && (
                <button
                    onClick={() => {
                        atBottomRef.current = true;
                        setShowJump(false);
                        scrollToBottom(true);
                    }}
                    className="absolute bottom-4 right-4 w-9 h-9 rounded-full bg-white shadow-md border border-slate-200 flex items-center justify-center text-slate-600 hover:text-primary"
                    aria-label="Jump to latest message"
                >
                    <FaArrowDown className="text-sm" />
                </button>
            )}

            {menu && (
                <div
                    className="fixed z-50 bg-white border border-slate-200 rounded-lg shadow-xl py-1 text-sm"
                    style={{ top: menu.y, left: menu.x }}
                    onClick={(e) => e.stopPropagation()}
                >
                    <button
                        onClick={copyText}
                        className="flex items-center gap-2 w-full px-4 py-2 text-slate-700 hover:bg-slate-50"
                    >
                        <FaCopy className="text-xs" /> Copy text
                    </button>
                </div>
            )}
        </div>
    );
}
