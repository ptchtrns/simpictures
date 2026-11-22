'use client';

import { faXmark } from '@fortawesome/free-solid-svg-icons';
import {
  createContext,
  MouseEvent,
  ReactNode,
  HTMLAttributes,
  Ref,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { ModalContext } from '../layout/ModalWrapper';
import { RoundedButton } from './RoundedButton';
import BlockElement from './BlockElement';
import { cn } from '@/lib/utils/cn';
import { createPortal } from 'react-dom';

// A modal <dialog> sits in the browser's top layer, above anything portalled
// into document.body. Popups inside a modal portal into its dialog instead.
export const PortalContainerContext = createContext<HTMLElement | null>(null);

export const usePortalContainer = () =>
  useContext(PortalContainerContext) ?? undefined;

interface ModalProps {
  children: ReactNode;
  isOpen: boolean;
  label: string;
  fullHeight?: boolean;
  closeOnBackgroundClick?: boolean;
  isNarrow?: boolean;
  withCloseButton?: boolean;
  isPicture?: boolean;
  onClose?: () => void;
  /** Rendered beside the card, e.g. fixed controls that stay put when it moves. */
  beside?: ReactNode;
  /** Swipe handlers of the card, horizontal drags are left to them. */
  swipeHandlers?: HTMLAttributes<HTMLDivElement> & {
    ref?: Ref<HTMLDivElement>;
  };
}

const ModalInner = ({
  children,
  isOpen = false,
  label,
  fullHeight = false,
  isNarrow = false,
  withCloseButton = false,
  isPicture = false,
  closeOnBackgroundClick = true,
  onClose = () => {},
  beside,
  swipeHandlers,
}: ModalProps) => {
  const { incrementModals, decrementModals, subscribe } =
    useContext(ModalContext);
  const modalRef = useRef<HTMLDialogElement>(null);
  const [dialog, setDialog] = useState<HTMLDialogElement | null>(null);
  const setModalRef = useCallback((node: HTMLDialogElement | null) => {
    modalRef.current = node;
    setDialog(node);
  }, []);

  useEffect(() => {
    const modal = modalRef.current;

    if (isOpen) {
      incrementModals();
      modal?.showModal();
    } else {
      modal?.close();
    }
    return () => {
      if (isOpen) decrementModals();
      if (modal?.open) modal.close();
    };
  }, [isOpen, incrementModals, decrementModals]);

  useEffect(() => {
    const el = modalRef.current;
    const handler = (e: Event) => {
      e.preventDefault();
      onClose();
    };
    el?.addEventListener('cancel', handler);
    return () => el?.removeEventListener('cancel', handler);
  }, [onClose]);

  useEffect(() => {
    return subscribe(onClose);
  }, [subscribe, onClose]);

  return createPortal(
    <dialog
      ref={setModalRef}
      className={cn(
        'w-screen h-screen max-w-none max-h-none m-0 p-0 border-0 bg-transparent overflow-y-scroll [scrollbar-gutter:stable_both-edges] open:flex justify-center items-center backdrop:bg-black/70 backdrop:backdrop-blur-lg text-sp-gray-700 dark:text-sp-gray-200',
        !fullHeight && 'pt-8 pb-20',
        // A card swiped aside should not scroll the dialog sideways
        swipeHandlers && 'overflow-x-hidden',
      )}
      onClick={(e) => {
        if (closeOnBackgroundClick && e.target === e.currentTarget) onClose();
      }}
      aria-modal="true"
      aria-label={label}
    >
      <BlockElement
        bgVariant={isPicture ? 'default' : 'overlay'}
        className={cn(
          'relative my-auto overflow-hidden w-full flex flex-col mx-3 sm:mx-14',
          {
            'p-6': !isPicture,
            'md:w-140 md:mx-auto': isNarrow,
            'h-3/4 md:h-1/2': fullHeight,
          },
          !isNarrow &&
            cn(
              'md:mx-32 xl:mx-52',
              isPicture ? '2xl:w-325 2xl:mx-auto' : '2xl:w-295 2xl:mx-auto',
            ),
          swipeHandlers && 'touch-pan-y touch-pinch-zoom',
        )}
        onClick={(e: MouseEvent<HTMLDivElement>) => e.stopPropagation()}
        {...swipeHandlers}
      >
        {withCloseButton && (
          <div className="block absolute top-3 right-3 z-20">
            <RoundedButton
              icon={faXmark}
              onClick={() => onClose()}
              aria-label="Close"
            />
          </div>
        )}
        <PortalContainerContext value={dialog}>
          {children}
        </PortalContainerContext>
      </BlockElement>
      {beside}
    </dialog>,
    document.body,
  );
};

const emptySubscribe = () => () => {};

const useMounted = () =>
  useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

const Modal = (props: ModalProps) => {
  const mounted = useMounted();

  if (!mounted) return null;

  return <ModalInner {...props} />;
};

export default Modal;
