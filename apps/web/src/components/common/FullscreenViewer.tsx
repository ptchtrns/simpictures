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
import { AnimatePresence } from 'framer-motion';
import {
  TransformWrapper,
  TransformComponent,
  useControls,
} from 'react-zoom-pan-pinch';
import { useDoubleClick } from '@/hooks/useDoubleClick';

const FullscreenViewerButtons = ({
  setFullscreen,
}: {
  setFullscreen: Dispatch<SetStateAction<boolean>>;
}) => {
  const { zoomIn, zoomOut, resetTransform } = useControls();
  return (
    <>
      <RoundedButton icon={faMagnifyingGlassMinus} onClick={() => zoomOut()} aria-label="Zoom out" />
      <RoundedButton icon={faMagnifyingGlassPlus} onClick={() => zoomIn()} aria-label="Zoom in" />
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
  const { incrementModals, decrementModals, modalsCount } =
    useContext(ModalContext);
  const imageRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLDivElement | null>(null);
  const [initialScale, setInitialScale] = useState(0.8);
  const bgRef = useRef(null);

  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const hasDragged = useRef(false);
  const isMouseDown = useRef(false);

  const handleMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    isMouseDown.current = true;
    hasDragged.current = false;
    dragStart.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!isMouseDown.current) return;
    const dx = Math.abs(e.clientX - dragStart.current.x);
    const dy = Math.abs(e.clientY - dragStart.current.y);
    if (dx > 5 || dy > 5) {
      hasDragged.current = true;
      setIsDragging(true);
    }
  };

  const handleMouseUp = () => {
    isMouseDown.current = false;
    setIsDragging(false);
  };

  useDoubleClick({
    ref: bgRef,
    latency: 250,
    onSingleClick: () => {
      if (!hasDragged.current) {
        setFullscreen((prev) => !prev);
      }
    },
  });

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
    const escTrigger = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFullscreen(false);
    };
    window.addEventListener('keydown', escTrigger);
    return () => window.removeEventListener('keydown', escTrigger);
  }, [setFullscreen]);

  useEffect(() => {
    if (
      modalsCount > 1 &&
      modalRef.current &&
      modalRef.current.querySelector('.simpictures-modal')
    ) {
      modalRef.current.style.overflowY = 'hidden';
      modalRef.current.scrollTop = 0;
    } else if (modalsCount <= 1 && modalRef.current) {
      modalRef.current.style.overflowY = 'auto';
    }
  }, [modalsCount]);

  useEffect(() => {
    if (fullscreen) document.body.style.touchAction = 'none';
    else document.body.style.touchAction = 'auto';
  }, [fullscreen]);

  return (
    <AnimatePresence>
      {fullscreen && (
        <TransformWrapper minScale={initialScale} initialScale={initialScale}>
          <div
            className="simpictures-modal fixed top-4 right-4 flex items-center gap-2 z-30"
            ref={modalRef}
          >
            <FullscreenViewerButtons setFullscreen={setFullscreen} />
          </div>
          <div
            ref={bgRef}
            className="fixed top-0 right-0 bottom-0 left-0 bg-black/70 backdrop-blur-lg flex justify-center items-center overflow-hidden select-none z-25"
            style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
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
    </AnimatePresence>
  );
};

export default FullscreenViewer;
