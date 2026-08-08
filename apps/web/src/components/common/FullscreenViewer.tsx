'use client';

import {
  Dispatch,
  MouseEvent,
  ReactNode,
  SetStateAction,
  useContext,
  useEffect,
  useRef,
  useState,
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

const FullscreenViewerButtons = ({
  setFullscreen,
}: {
  setFullscreen: Dispatch<SetStateAction<boolean>>;
}) => {
  const { zoomIn, zoomOut, resetTransform } = useControls();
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
      <RoundedButton
        icon={faClose}
        aria-label="Close"
        onClick={() => {
          setFullscreen(false);
          resetTransform();
        }}
      />
    </>
  );
};

const FullscreenViewer = ({
  fullscreen,
  setFullscreen,
  children,
}: {
  fullscreen: boolean;
  setFullscreen: Dispatch<SetStateAction<boolean>>;
  children: ReactNode;
}) => {
  const { incrementModals, decrementModals } = useContext(ModalContext);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const imageRef = useRef<HTMLDivElement>(null);
  const [initialScale, setInitialScale] = useState(0.8);

  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const isMouseDown = useRef(false);
  const didDrag = useRef(false);

  const handleMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    isMouseDown.current = true;
    didDrag.current = false;
    dragStart.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!isMouseDown.current) return;
    const dx = Math.abs(e.clientX - dragStart.current.x);
    const dy = Math.abs(e.clientY - dragStart.current.y);
    if (dx > 5 || dy > 5) {
      setIsDragging(true);
      didDrag.current = true;
    }
  };

  const handleMouseUp = () => {
    isMouseDown.current = false;
    setIsDragging(false);
  };

  const handleBackdropClick = (e: MouseEvent<HTMLDivElement>) => {
    if (didDrag.current) return;
    const rect = imageRef.current?.getBoundingClientRect();
    const clickedInsideImage =
      rect &&
      e.clientX >= rect.left &&
      e.clientX <= rect.right &&
      e.clientY >= rect.top &&
      e.clientY <= rect.bottom;
    if (!clickedInsideImage) setFullscreen(false);
  };

  useEffect(() => {
    const updateScale = () => {
      const windowWidth = window.innerWidth;
      const windowHeight = window.innerHeight;
      let scale = 1;
      const ratio = windowWidth / windowHeight;
      if (ratio > 1.5) {
        scale = 1 / ratio;
      }
      setInitialScale(scale);
    };

    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  useEffect(() => {
    let wasFullscreen = false;
    if (fullscreen) {
      wasFullscreen = true;
      incrementModals();
    }
    return () => {
      if (wasFullscreen) decrementModals();
    };
  }, [fullscreen, incrementModals, decrementModals]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (fullscreen) dialog?.showModal();
    else dialog?.close();
  }, [fullscreen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    const handler = (e: Event) => {
      e.preventDefault();
      setFullscreen(false);
    };
    dialog?.addEventListener('cancel', handler);
    return () => dialog?.removeEventListener('cancel', handler);
  }, [setFullscreen]);

  useEffect(() => {
    if (fullscreen) document.body.style.touchAction = 'none';
    else document.body.style.touchAction = 'auto';
  }, [fullscreen]);

  return (
    <dialog
      ref={dialogRef}
      aria-label="Fullscreen image viewer"
      className="w-screen h-screen max-w-none max-h-none m-0 p-0 border-0 bg-transparent overflow-hidden"
    >
      {fullscreen && (
        <TransformWrapper
          minScale={initialScale}
          initialScale={initialScale}
          centerOnInit
          wheel={{ step: 0.001 }}
        >
          <div className="simpictures-modal fixed top-4 right-4 flex items-center gap-2 z-30">
            <FullscreenViewerButtons setFullscreen={setFullscreen} />
          </div>
          <div
            className="fixed top-0 right-0 bottom-0 left-0 bg-black/70 backdrop-blur-lg flex justify-center items-center overflow-hidden select-none z-25"
            style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onClick={handleBackdropClick}
          >
            <TransformComponent>
              <div
                ref={imageRef}
                className="w-screen h-screen flex justify-center items-center p-0.5 sm:p-4 box-border"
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
