"use client";

import { Music, Pause, Play, ScrollText, Volume2 } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { safeMediaUrl } from "@/lib/safe-url";

function formatSec(sec) {
	if (!Number.isFinite(sec) || sec <= 0) return "0:00";
	const m = Math.floor(sec / 60);
	const s = Math.floor(sec % 60);
	return `${m}:${String(s).padStart(2, "0")}`;
}

export function SchoolAnthemPlayer({
	title = "School Anthem",
	audioUrl = "",
	lyrics = "",
	compact = false,
}) {
	const src = safeMediaUrl(audioUrl);
	const audioRef = useRef(null);
	const [playing, setPlaying] = useState(false);
	const [progress, setProgress] = useState(0);
	const [duration, setDuration] = useState(0);
	const [showLyrics, setShowLyrics] = useState(false);

	if (!src) return null;

	const togglePlay = () => {
		const el = audioRef.current;
		if (!el) return;
		if (playing) {
			el.pause();
			setPlaying(false);
		} else {
			el.play()
				.then(() => setPlaying(true))
				.catch(() => setPlaying(false));
		}
	};

	const seek = (e) => {
		const el = audioRef.current;
		if (!el || !duration) return;
		const pct = Number(e.target.value);
		el.currentTime = (pct / 100) * duration;
		setProgress(el.currentTime);
	};

	const pct = duration > 0 ? Math.min(100, (progress / duration) * 100) : 0;

	return (
		<div
			className={
				compact
					? "rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5"
					: "rounded-xl border border-border bg-card p-4"
			}
		>
			{/* biome-ignore lint/a11y/useMediaCaption: School anthem lyrics are displayed below in expandable panel */}
			<audio
				key={src}
				ref={audioRef}
				src={src}
				preload="metadata"
				onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
				onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime || 0)}
				onEnded={() => setPlaying(false)}
			/>

			<div className="flex flex-wrap items-center gap-3">
				<Button
					type="button"
					size="icon"
					onClick={togglePlay}
					aria-label={playing ? "Pause school anthem" : "Play school anthem"}
					className="size-10 shrink-0 rounded-full bg-emerald-600 text-white hover:bg-emerald-700"
				>
					{playing ? (
						<Pause className="size-4" />
					) : (
						<Play className="ml-0.5 size-4" />
					)}
				</Button>

				<div className="min-w-44 flex-1">
					<div className="flex items-center gap-2 text-sm font-semibold">
						<Music className="size-3.5 text-emerald-500" />
						<span className="truncate">{title}</span>
					</div>
					<div className="mt-1.5 flex items-center gap-2">
						<input
							type="range"
							min="0"
							max="100"
							step="0.5"
							value={pct}
							onChange={seek}
							aria-label="Anthem progress"
							className="h-1.5 flex-1 cursor-pointer accent-emerald-500"
						/>
						<span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
							{formatSec(progress)} / {formatSec(duration)}
						</span>
					</div>
				</div>

				<div className="flex items-center gap-2">
					<Volume2 className="hidden size-4 text-muted-foreground sm:block" />
					{lyrics && (
						<Button
							type="button"
							size="sm"
							variant="outline"
							onClick={() => setShowLyrics((v) => !v)}
						>
							<ScrollText className="size-3.5" />
							{showLyrics ? "Hide Lyrics" : "Lyrics"}
						</Button>
					)}
				</div>
			</div>

			{showLyrics && lyrics && (
				<pre className="mt-3 max-h-52 overflow-y-auto whitespace-pre-wrap rounded-lg border border-border bg-background/70 p-3 font-sans text-xs leading-6 text-foreground">
					{lyrics}
				</pre>
			)}
		</div>
	);
}
