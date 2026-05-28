import { createMemo, onMount, onCleanup, For } from 'solid-js';
import { createHomelabData } from './hooks/useHomelabData';
import { mockSource } from './data/mock';
import { CANVAS_WIDTH, CANVAS_HEIGHT } from './constants';
import { Header } from './components/Header';
import { SummarySection } from './components/SummarySection';
import { DeviceCard } from './components/DeviceCard';
import './styles/globals.css';

export default function App() {
  let canvasRef: HTMLDivElement | undefined;
  const { data, stale } = createHomelabData(mockSource);
  const devices = createMemo(() => data()?.devices ?? []);

  const fitCanvas = () => {
    if (!canvasRef) return;
    const scale = Math.min(window.innerWidth / CANVAS_WIDTH, window.innerHeight / CANVAS_HEIGHT);
    canvasRef.style.transform = `scale(${scale})`;
  };

  onMount(() => {
    fitCanvas();
    window.addEventListener('resize', fitCanvas);
    onCleanup(() => window.removeEventListener('resize', fitCanvas));
  });

  return (
    <div class="stage">
      <div class="canvas" ref={canvasRef}>
        <Header devices={devices()} stale={stale()} />
        <main>
          <SummarySection devices={devices()} />
          <section class="devices">
            <For each={devices()}>
              {(device) => <DeviceCard device={device} />}
            </For>
          </section>
        </main>
      </div>
    </div>
  );
}
