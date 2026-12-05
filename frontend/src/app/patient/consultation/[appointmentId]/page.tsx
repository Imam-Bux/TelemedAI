"use client"
import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { FaArrowLeft, FaUserMd } from 'react-icons/fa';
import ChatThread, { ChatMessageView } from '@/components/chat/ChatThread';

interface Message {
    id?: string;
    senderId?: string;
    senderRole?: string;
    senderName?: string;
    message: string;
    createdAt?: string;
}

interface RoomInfo {
    id?: string;
    doctor?: { fullName?: string };
    patient?: { fullName?: string };
}

export default function PatientConsultationPage() {
    const params = useParams<{ appointmentId: string }>();
    const appointmentId = params?.appointmentId as string;

    const [roomId, setRoomId] = useState('');
    const [roomInfo, setRoomInfo] = useState<RoomInfo | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState('');

    const loadRoom = useCallback(async () => {
        if (!appointmentId) return;
        setError('');
        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/chat/room/${appointmentId}`, {
                method: 'GET',
                credentials: 'include'
            });
            const data = await res.json();
            if (!res.ok || data?.error) {
                setError(data.message || 'Unable to load chat room');
                return;
            }
            setRoomId(data.room?.id || '');
            setRoomInfo(data.room || null);
            setMessages(data.messages || []);
        } catch (err) {
            setError('Server connection failed');
        }
    }, [appointmentId]);

    useEffect(() => {
        setLoading(true);
        loadRoom().finally(() => setLoading(false));
        const intervalId = window.setInterval(() => {
            loadRoom();
        }, 10000);
        return () => window.clearInterval(intervalId);
    }, [loadRoom]);

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        const text = newMessage.trim();
        if (!text || !roomId || sending) return;

        setSending(true);
        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/chat/${roomId}/message`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify({ message: text })
            });
            const data = await res.json();
            if (res.ok && data?.message) {
                setMessages((prev) => [...prev, data.message]);
                setNewMessage('');
            } else {
                setError(data.message || 'Failed to send message');
            }
        } catch (err) {
            setError('Server connection failed');
        } finally {
            setSending(false);
        }
    };

    const chatMessages: ChatMessageView[] = messages.map((m) => ({
        id: m.id,
        senderRole: m.senderRole || '',
        senderName: m.senderName || (m.senderRole === 'doctor' ? roomInfo?.doctor?.fullName || 'Doctor' : 'You'),
        message: m.message,
        createdAt: m.createdAt,
    }));

    return (
        <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8 text-secondary">
            <div className="max-w-3xl mx-auto">
                <div className="flex items-center justify-between mb-6">
                    <Link
                        href="/patient/appointments"
                        className="p-2.5 bg-white hover:bg-slate-100 rounded-xl text-secondary transition-colors inline-flex items-center gap-2 text-sm font-semibold border border-slate-200"
                    >
                        <FaArrowLeft /> Back to Appointments
                    </Link>
                    <h1 className="text-2xl font-bold text-secondary">Consultation</h1>
                </div>

                {error && (
                    <div className="mb-4 p-4 bg-red-50 border border-red-200 text-red-600 rounded-xl text-sm text-center">
                        {error}
                    </div>
                )}

                <div className="bg-white rounded-3xl shadow-xl border border-primary/20 overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-100 bg-primary/5 flex items-center gap-3">
                        <div className="w-11 h-11 rounded-full bg-primary/15 flex items-center justify-center text-primary">
                            <FaUserMd />
                        </div>
                        <div>
                            <p className="font-bold text-secondary">
                                Dr. {roomInfo?.doctor?.fullName || 'Doctor'}
                            </p>
                            <p className="text-xs text-slate-500">Consultation ID: {appointmentId}</p>
                        </div>
                    </div>

                    {loading ? (
                        <div className="h-[420px] flex items-center justify-center bg-slate-50">
                            <p className="text-slate-500 text-sm">Loading chat...</p>
                        </div>
                    ) : messages.length === 0 ? (
                        <div className="h-[420px] flex items-center justify-center bg-slate-50">
                            <p className="text-slate-400 text-xs">
                                No messages yet. Start the conversation with your doctor.
                            </p>
                        </div>
                    ) : (
                        <div className="h-[420px] bg-slate-50">
                            <ChatThread
                                className="h-full"
                                messages={chatMessages}
                                rightRole="patient"
                                emptyText="No messages yet. Start the conversation with your doctor."
                            />
                        </div>
                    )}

                    <form onSubmit={handleSend} className="flex gap-2 p-4 bg-white border-t border-slate-100">
                        <input
                            type="text"
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            placeholder="Type your message..."
                            className="flex-1 px-4 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-primary"
                        />
                        <button
                            type="submit"
                            disabled={sending || !newMessage.trim() || !roomId}
                            className="px-6 py-2 bg-primary text-secondary font-bold text-sm rounded-xl hover:bg-primary/90 disabled:opacity-50"
                        >
                            {sending ? 'Sending...' : 'Send'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}

