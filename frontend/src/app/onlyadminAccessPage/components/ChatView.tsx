"use client"
import React, { useState, useEffect, useCallback } from 'react';
import { FaArrowLeft, FaComments, FaUserMd, FaLock } from 'react-icons/fa';
import ChatThread from '@/components/chat/ChatThread';

interface ChatRoom {
    id: string;
    appointmentId: string;
    patient?: { id: string; fullName?: string; email?: string };
    doctor?: { id: string; fullName?: string; email?: string };
    messageCount: number;
    lastMessage?: string;
    lastMessageAt?: string;
    createdAt?: string;
    status: string;
}

interface ChatMessage {
    id?: string;
    senderId?: string;
    senderRole?: string;
    senderName?: string;
    message: string;
    createdAt?: string;
}

interface RoomDetail {
    id: string;
    appointment?: { date?: string; time?: string; status?: string };
    patient?: { fullName?: string; email?: string };
    doctor?: { fullName?: string; email?: string };
}

const initials = (name?: string) =>
    (name || '?')
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join('');

export default function ChatView() {
    const [rooms, setRooms] = useState<ChatRoom[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [selectedId, setSelectedId] = useState('');
    const [roomDetail, setRoomDetail] = useState<RoomDetail | null>(null);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [detailLoading, setDetailLoading] = useState(false);

    const loadRooms = useCallback(async (silent = false) => {
        if (!silent) {
            setLoading(true);
        }
        setError('');
        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/chat/admin/rooms`, {
                method: 'GET',
                credentials: 'include'
            });
            const data = await res.json();
            if (!res.ok || data?.error) {
                setError(data.message || 'Failed to load chat rooms');
                setRooms([]);
            } else {
                setRooms(Array.isArray(data) ? data : []);
            }
        } catch {
            setError('Server connection failed');
        } finally {
            if (!silent) {
                setLoading(false);
            }
        }
    }, []);

    useEffect(() => {
        loadRooms();
    }, [loadRooms]);

    const openRoom = useCallback(async (roomId: string) => {
        setSelectedId(roomId);
        setDetailLoading(true);
        setRoomDetail(null);
        setMessages([]);
        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/chat/admin/room/${roomId}`, {
                method: 'GET',
                credentials: 'include'
            });
            const data = await res.json();
            if (!res.ok || data?.error) {
                setError(data.message || 'Failed to load chat room');
                return;
            }
            setRoomDetail(data.room || null);
            setMessages(data.messages || []);
        } catch {
            setError('Server connection failed');
        } finally {
            setDetailLoading(false);
        }
    }, []);

    const refreshRoom = useCallback(async (roomId: string) => {
        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/chat/admin/room/${roomId}`, {
                method: 'GET',
                credentials: 'include'
            });
            const data = await res.json();
            if (!res.ok || data?.error) return;
            setRoomDetail(data.room || null);
            setMessages(data.messages || []);
        } catch {
            /* keep the last good data on a transient failure */
        }
    }, []);

    useEffect(() => {
        const intervalId = window.setInterval(() => {
            loadRooms(true);
            if (selectedId) {
                refreshRoom(selectedId).catch(() => {});
            }
        }, 10000);
        return () => window.clearInterval(intervalId);
    }, [loadRooms, refreshRoom, selectedId]);

    const closeRoom = () => {
        setSelectedId('');
        setRoomDetail(null);
        setMessages([]);
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(260px,340px)_1fr] gap-6 lg:items-start">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-bold text-slate-800">All Chat Rooms</h3>
                    <div className="bg-slate-100 px-4 py-2 rounded-xl text-sm font-semibold text-slate-600">
                        Total: {rooms.length}
                    </div>
                </div>

                {error && (
                    <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-sm">
                        {error}
                    </div>
                )}

                {loading ? (
                    <p className="text-slate-500 text-sm py-8 text-center">Loading chat rooms...</p>
                ) : rooms.length === 0 ? (
                    <p className="text-slate-500 text-sm py-8 text-center">No chat rooms yet.</p>
                ) : (
                    <div className="space-y-3 max-h-[560px] overflow-y-auto pr-1">
                        {rooms.map((room) => (
                            <button
                                key={room.id}
                                onClick={() => openRoom(room.id)}
                                className={`w-full text-left p-4 rounded-xl border transition-colors ${
                                    selectedId === room.id
                                        ? 'border-primary bg-primary/10'
                                        : 'border-slate-200 bg-slate-50 hover:border-primary/50'
                                }`}
                            >
                                <div className="flex items-center justify-between mb-1">
                                    <p className="font-bold text-sm text-slate-800 flex items-center gap-2">
                                        <FaComments className="text-primary" />
                                        {room.doctor?.fullName || 'Doctor'} & {room.patient?.fullName || 'Patient'}
                                    </p>
                                    <span className="text-[10px] text-slate-400">
                                        {new Date(room.lastMessageAt || room.createdAt || '').toLocaleDateString()}
                                    </span>
                                </div>
                                <p className="text-xs text-slate-500">
                                    {room.patient?.email} <span className="text-slate-300">/</span> {room.doctor?.email}
                                </p>
                                <p className="text-xs text-slate-500 mt-1 truncate">
                                    {room.lastMessage ? `Last: ${room.lastMessage}` : 'No messages yet.'}
                                </p>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col h-[640px]">
                {!selectedId ? (
                    <div className="h-full flex items-center justify-center">
                        <p className="text-slate-400 text-sm">Select a chat room to view the conversation.</p>
                    </div>
                ) : (
                    <>
                        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 bg-white">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-sm shrink-0">
                                    {initials(roomDetail?.doctor?.fullName)}
                                </div>
                                <div className="min-w-0">
                                    <p className="font-bold text-sm text-slate-800 truncate">
                                        {roomDetail?.doctor?.fullName || 'Doctor'}
                                    </p>
                                    <p className="text-xs text-slate-400 truncate">
                                        with {roomDetail?.patient?.fullName || 'Patient'}
                                        {roomDetail?.appointment?.date
                                            ? ` • ${roomDetail.appointment.date} ${roomDetail.appointment.time || ''}`
                                            : ''}
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={closeRoom}
                                className="text-xs text-blue-600 font-semibold hover:underline flex items-center gap-1 shrink-0"
                            >
                                <FaArrowLeft /> Close
                            </button>
                        </div>

                        <div className="flex-1 min-h-0 bg-slate-50">
                            {detailLoading ? (
                                <div className="h-full flex items-center justify-center">
                                    <p className="text-slate-500 text-sm">Loading messages...</p>
                                </div>
                            ) : (
                                <ChatThread
                                    className="h-full"
                                    messages={messages}
                                    rightRole="patient"
                                    emptyText="No messages in this chat."
                                />
                            )}
                        </div>

                        <div className="flex items-center justify-center gap-2 px-4 py-3 border-t border-slate-100 bg-white text-xs text-slate-400">
                            <FaLock className="text-[10px]" />
                            Admin view — read only. Messages are sent by the doctor or patient.
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
