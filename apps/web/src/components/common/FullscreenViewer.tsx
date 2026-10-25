'use client';

import {
  Dispatch,
  MouseEvent,
  PointerEvent,
  ReactNode,
  SetStateAction,
  useContext,
  useEffect,
  useRef,
} from 'react';
import { ModalContext } from '@/components/layout/ModalWrapper';
import { RoundedButton } from '@/components/common/RoundedButton';
import {
  faClose,
  faMagnifyingGlassMinus,
  faMagnifyingGlassPlus,
} from '@fortawesome/free-solid-svg-icons';
import {
  TransformWrapper,
  TransformComponent,
  useControls,
} from 'react-zoom-pan-pinch';

const FullscreenViewerButtons = ({ onClose }: { onClose: () => void }) => {
  const { zoomIn, zoomOut } = useControls();
  return (
    <>
      <RoundedButton
        icon={faMagnifyingGlassMinus}
        onClick={() => zoomOut()}
        aria-label="Zoom out"
      />
      <RoundedButton
        icon={faMagnifyingGlassPlus}
        onClick={() => zoomIn()}
        aria-label="Zoom in"
      />
      <RoundedButton icon={faClose} aria-label="Close" onClick={onClose} />
    </>
  );
};

/**
 * The children are the zoomed content, so the library keeps their edges inside
 * the screen. They should fit the screen minus `--fullscreen-gap` on each side,
 * either by `aspectRatio` or by their own size.
 */
const FullscreenViewer = ({
  fullscreen,
  setFullscreen,
  aspectRatio,
  children,
}: {
  fullscreen: boolean;
  setFullscreen: Dispatch<SetStateAction<boolean>>;
  /** CSS aspect ratio of the content, sizes it to fit the screen. */
  aspectRatio?: string | null;
  children: ReactNode;
}) => {
  const { incrementModals, decrementModals } = useContext(ModalContext);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const pointerStart = useRef({ x: 0, y: 0 });

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    pointerStart.current = { x: e.clientX, y: e.clientY };
  };

  // Closes on a click beside the content, but not at the end of a drag.
  const handleBackgroundClick = (e: MouseEvent<HTMLDivElement>) => {
    const moved =
      Math.abs(e.clientX - pointerStart.current.x) > 5 ||
      Math.abs(e.clientY - pointerStart.current.y) > 5;
    if (moved || contentRef.current?.contains(e.target as Node)) return;
    setFullscreen(false);
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!fullscreen) {
      dialog?.close();
      return;
    }
    dialog?.showModal();
    incrementModals();
    document.body.style.touchAction = 'none';
    return () => {
      decrementModals();
      document.body.style.touchAction = 'auto';
    };
  }, [fullscreen, incrementModals, decrementModals]);

  return (
    <dialog
      ref={dialogRef}
      aria-label="Fullscreen image viewer"
      className="w-screen h-screen max-w-none max-h-none m-0 p-0 border-0 bg-transparent overflow-hidden"
      onCancel={(e) => {
        e.preventDefault();
        setFullscreen(false);
      }}
    >
      {fullscreen && (
        <TransformWrapper centerOnInit centerZoomedOut wheel={{ step: 0.001 }}>
          <div className="simpictures-modal fixed top-4 right-4 flex items-center gap-2 z-30">
            <FullscreenViewerButtons onClose={() => setFullscreen(false)} />
          </div>
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-lg select-none z-25 cursor-grab active:cursor-grabbing [--fullscreen-gap:0.125rem] sm:[--fullscreen-gap:1rem]"
            onPointerDownCapture={handlePointerDown}
            onClick={handleBackgroundClick}
          >
            <TransformComponent wrapperClass="w-screen! h-dvh!">
              <div
                ref={contentRef}
                style={
                  aspectRatio
                    ? {
                        width: `min(100vw - 2 * var(--fullscreen-gap), (100dvh - 2 * var(--fullscreen-gap)) * (${aspectRatio}))`,
                      }
                    : undefined
                }
              >
                {children}
              </div>
            </TransformComponent>
          </div>
        </TransformWrapper>
      )}
    </dialog>
  );
};

export default FullscreenViewer;
