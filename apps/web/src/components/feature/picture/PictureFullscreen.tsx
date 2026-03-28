import {
  Dispatch,
  MouseEvent,
  SetStateAction,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import ImageDisplay from './PictureDisplay';
import { ModalContext } from '@/components/common/ModalWrapper';
import { RoundedButton } from '@/components/common/RoundedButton';
import {
  faClose,
  faMagnifyingGlassMinus,
  faMagnifyingGlassPlus,
} from '@fortawesome/free-solid-svg-icons';
import { AnimatePresence, motion } from 'framer-motion';
import {
  TransformWrapper,
  TransformComponent,
  useControls,
} from 'react-zoom-pan-pinch';
import { useDoubleClick } from '@/hooks/useDoubleClick';

const PictureFullscreenButtons = ({
  setFullscreen,
}: {
  setFullscreen: Dispatch<SetStateAction<boolean>>;
}) => {
  const { zoomIn, zoomOut, resetTransform } = useControls();
  return (
    <>
      <RoundedButton icon={faMagnifyingGlassMinus} onClick={() => zoomOut()} />
      <RoundedButton icon={faMagnifyingGlassPlus} onClick={() => zoomIn()} />
      <RoundedButton
        icon={faClose}
        onClick={() => {
          setFullscreen(false);
          resetTransform();
        }}
      />
    </>
  );
};

// TODO: make this a common component, to support not only pictures, but all images

const PictureFullscreen = ({
  fullscreen,
  setFullscreen,
  image,
  alt,
  aspectRatio,
  previewHash,
  storageVersion,
  noRounded,
  isProcessing,
}: {
  fullscreen: boolean;
  setFullscreen: Dispatch<SetStateAction<boolean>>;
  image: string;
  alt: string;
  aspectRatio: string;
  previewHash: string;
  storageVersion: 1 | 2;
  noRounded?: boolean;
  isProcessing?: boolean;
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
    if (!isMouseDown.current) return; // Only check drag if mouse is down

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

      // Start with full scale
      let scale = 1;

      // If window is much wider than tall, reduce the scale
      const ratio = windowWidth / windowHeight;
      if (ratio > 1.5) {
        // you can adjust this threshold
        scale = 1 / ratio; // the wider it is, the smaller the scale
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
      if (wasFullscreen) {
        decrementModals();
      }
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
      // Disable scroll for modalRef when multiple modals are open
      modalRef.current.style.overflowY = 'hidden';
      modalRef.current.scrollTop = 0;
    } else if (modalsCount <= 1 && modalRef.current) {
      // Enable scroll for modalRef when no or one modal is open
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
          <motion.div
            className="simpictures-modal fixed top-4 right-4 flex items-center gap-2 z-30"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.1 }}
            ref={modalRef}
          >
            <PictureFullscreenButtons setFullscreen={setFullscreen} />
          </motion.div>
          <motion.div
            ref={bgRef}
            className={`fixed top-0 right-0 bottom-0 left-0 bg-black/70 backdrop-blur-lg flex justify-center items-center overflow-hidden select-none z-25`}
            style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.1 }}
          >
            <TransformComponent>
              <div
                ref={imageRef}
                className="w-screen h-screen flex justify-center items-center p-0.5 sm:p-4 box-border"
              >
                <ImageDisplay
                  image={image}
                  alt={alt}
                  aspectRatio={aspectRatio}
                  previewHash={previewHash}
                  isProcessing={isProcessing}
                  size="full"
                  storageVersion={storageVersion}
                  draggable={false}
                  noRounded={noRounded}
                  className={`max-w-full object-contain`}
                />
              </div>
            </TransformComponent>
          </motion.div>
        </TransformWrapper>
      )}
    </AnimatePresence>
  );
};

export default PictureFullscreen;
