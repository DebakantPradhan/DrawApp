'use client';

import { useParams } from 'next/navigation';

import RoomCanvasBoard from '@/components/canvas/RoomCanvasBoard';

export default function RoomPage() {
	const { slug } = useParams<{ slug: string }>();

	return <RoomCanvasBoard slug={slug} />;
}
