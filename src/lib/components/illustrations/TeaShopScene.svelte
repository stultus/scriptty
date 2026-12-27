<script lang="ts">
	// The welcome scene. At night the last bus is leaving in the rain; by day
	// the first bus is arriving. It is the same drawing as on the website.
	let { night }: { night: boolean } = $props();
</script>

{#snippet palm()}
	<path d="M0 0C-4-70 6-150 34-222M14 0C12-70 20-146 42-216" />
	<path d="M38-222C10-262-34-266-66-236C-34-246-4-242 38-222Z" />
	<path d="M38-222C2-236-42-216-56-176C-30-204 0-216 38-222Z" />
	<path d="M38-222C36-264 66-296 106-292C76-276 54-256 38-222Z" />
	<path d="M38-222C66-256 114-254 138-220C106-234 74-234 38-222Z" />
	<path d="M38-222C74-226 108-200 112-160C94-190 70-210 38-222Z" />
	<circle cx="32" cy="-210" r="7" />
	<circle cx="48" cy="-208" r="7" />
{/snippet}

<svg class="scene" viewBox="0 0 1440 500" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
	{#if !night}
		<circle class="bulb" cx="1010" cy="150" r="58" />
	{/if}

	<g class="line faint">
		<g transform="translate(752 440) scale(1.12)">{@render palm()}</g>
		<g transform="translate(890 440) scale(.76)">{@render palm()}</g>
		<path
			d="M-600 40C-300 120 -200 20 0 64C240 128 560 128 812 74C1010 128 1240 128 1440 62C1600 20 1800 110 2040 60"
		/>
		<path d="M812 440V52M782 74H842M790 92H834" />
		{#if !night}
			<path d="M1236 36q12-12 22 0q10-12 22 0M1130 62q12-12 22 0q10-12 22 0" />
		{/if}
	</g>

	{#if night}
		<g class="line rain">
			<path d="M30-20L-50 460M850-20L770 460M1150-20L1070 460M1470-20L1390 460" />
			<path d="M640-20L560 460M930-20L850 460M1230-20L1150 460M1540-20L1460 460" />
			<path d="M700-20L620 460M1000-20L920 460M1310-20L1230 460" />
			<path d="M780-20L700 460M1080-20L1000 460M1390-20L1310 460" />
		</g>
	{/if}

	<g class="line">
		<!-- back wall and shelf -->
		<path class="fill" d="M112 440V190H512V440" />
		<path d="M250 262H486" />
		<path
			d="M268 262V232Q268 226 274 226H292Q298 226 298 232V262M274 226V218H292V226M312 262V232Q312 226 318 226H336Q342 226 342 232V262M318 226V218H336V226M356 262V232Q356 226 362 226H380Q386 226 386 232V262M362 226V218H380V226"
		/>
		<path d="M412 262V240H470V262M412 251H470" />
		<!-- bananas -->
		<path d="M150 178V206" />
		<path
			class="fill"
			d="M146 206C128 210 116 226 118 246C122 252 128 250 130 244C132 230 138 220 148 214ZM154 206C172 210 184 226 182 246C178 252 172 250 170 244C168 230 162 220 152 214ZM144 208C132 222 130 242 136 260C141 265 147 262 147 256C143 240 145 226 150 212ZM156 208C168 222 170 242 164 260C159 265 153 262 153 256C157 240 155 226 150 212Z"
		/>
		<!-- counter -->
		<path class="fill" d="M92 440L100 346Q101 336 111 336H398Q408 336 409 346L417 440Z" />
		<path d="M96 372H412" />
		<!-- boiler -->
		<path
			class="fill"
			d="M306 336V290Q306 270 334 270Q362 270 362 290V336ZM322 270Q322 256 334 256Q346 256 346 270M306 304H362M362 318H376V326"
		/>
		<!-- glasses -->
		<path d="M196 336L193 312H213L210 336M226 336L223 312H243L240 336M194 320H212M224 320H242" />
		<!-- posts and roof -->
		<path class="fill" d="M100 440V176H112V440M512 440V176H524V440" />
		<path
			class="fill"
			d="M52 196C46 196 44 190 48 185L106 98Q111 90 121 89C240 76 390 76 508 89Q518 90 523 98L584 184C588 190 585 196 578 195C410 176 220 178 52 196Z"
		/>
		<path
			d="M132 88L92 191M196 82L172 184M262 80L252 181M330 79L334 180M396 81L416 183M460 85L498 187M82 140C220 126 412 126 552 139"
		/>
		<!-- bench -->
		<path d="M560 392H742M578 392L572 440M724 392L730 440M574 418H728" />
		<g transform={night ? 'translate(960 0)' : 'translate(1394 0) scale(-1 1)'}>
			<path
				class="fill"
				d="M20 402V226Q20 196 50 194C150 186 290 186 384 194Q408 196 414 220L432 318Q434 326 434 336V402Q434 412 424 412H30Q20 412 20 402Z"
			/>
			<path
				d="M44 230H86V290H44ZM100 230H142V290H100ZM156 230H198V290H156ZM212 230H254V290H212ZM268 230H310V290H268Z"
			/>
			<path d="M44 260H310M20 318H326M20 336H326M326 412V226H374V412M326 318H374" />
			<path d="M388 226H396Q402 226 404 234L418 304H388Z" />
			<path d="M60 191V180H330V191" />
			<circle class="fill" cx="106" cy="412" r="30" />
			<circle cx="106" cy="412" r="11" />
			<circle class="fill" cx="290" cy="412" r="30" />
			<circle cx="290" cy="412" r="11" />
		</g>
		<path d="M-600 440H2040" />
		<path
			class="faint"
			d="M-420 474H-300M-180 474H-60M60 474H180M300 474H420M540 474H660M780 474H900M1020 474H1140M1260 474H1380M1500 474H1620M1740 474H1860"
		/>
	</g>

	{#if night}
		<g class="swing">
			<circle class="bulb glow" cx="444" cy="286" r="78" />
			<path class="line" d="M444 184V262" />
			<path class="bulb" d="M436 262H452V272C466 278 468 302 444 304C420 302 422 278 436 272Z" />
		</g>
		<path class="lamp" d="M982 344V366" />
		<g class="line">
			<path
				class="fill"
				d="M628 392C620 360 626 326 646 312Q660 304 670 316C680 334 678 360 676 374L716 376Q726 378 726 388L722 436H740M628 392H700L698 436H716"
			/>
			<circle class="fill" cx="662" cy="284" r="20" />
			<path d="M644 278C646 262 674 256 682 274C670 276 656 274 644 278Z" />
			<path d="M650 330C652 352 668 360 702 344" />
			<path class="fill" d="M702 350L699 328H717L714 350Z" />
		</g>
	{:else}
		<g class="line">
			<path d="M444 184V262M436 262H452V272C466 278 468 302 444 304C420 302 422 278 436 272Z" />
			<path
				class="fill"
				d="M606 390C612 366 640 360 664 364L700 350Q712 346 718 356L738 390ZM700 350L694 390"
			/>
			<circle class="fill" cx="586" cy="372" r="19" />
			<path d="M570 362C576 348 600 350 604 366C592 362 580 360 570 362Z" />
			<path d="M620 372C628 384 646 384 660 374" />
		</g>
	{/if}
</svg>

<style>
	.scene {
		display: block;
		overflow: visible;
		width: 100%;
		height: 100%;
		color: var(--line);
	}
	.line,
	.line :global(.fill) {
		stroke: currentColor;
		stroke-width: 4;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.line {
		fill: none;
	}
	.line :global(.fill) {
		fill: var(--sky);
	}
	.faint {
		opacity: 0.4;
	}
	.bulb {
		fill: var(--bulb);
	}
	.glow {
		opacity: 0.16;
	}
	.lamp {
		stroke: #ff5a4a;
		stroke-width: 9;
		stroke-linecap: round;
	}
	.rain {
		opacity: 0.28;
		stroke-dasharray: 26 74;
	}
	.rain path {
		stroke-width: 3;
		animation: rain 1.1s linear infinite;
	}
	.rain path:nth-child(2) {
		animation-delay: -0.62s;
	}
	.rain path:nth-child(3) {
		animation-delay: -0.28s;
	}
	.rain path:nth-child(4) {
		animation-delay: -0.87s;
	}
	.swing {
		transform-origin: 444px 184px;
		animation: swing 4.5s ease-in-out infinite alternate;
	}
	@keyframes rain {
		to {
			stroke-dashoffset: -100;
		}
	}
	@keyframes swing {
		from {
			transform: rotate(-5deg);
		}
		to {
			transform: rotate(5deg);
		}
	}
</style>
