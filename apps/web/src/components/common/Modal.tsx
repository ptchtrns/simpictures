'use client';

import { faXmark } from '@fortawesome/free-solid-svg-icons';
import {
  MouseEvent,
  ReactNode,
  HTMLAttributes,
  useContext,
  useEffect,
  useRef,
} from 'react';
import { ModalContext } from '../layout/ModalWrapper';
import { RoundedButton } from './RoundedButton';
import BlockElement from './BlockElement';
import clsx from 'clsx';
import { twMerge } from 'tailwind-merge';
import { createPortal } from 'react-dom';
import dynamic from 'next/dynamic';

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
  swipeHandlers?: HTMLAttributes<HTMLElement>;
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
  swipeHandlers,
}: ModalProps) => {
  const { incrementModals, decrementModals, subscribe } =
    useContext(ModalContext);
  const modalRef = useRef<HTMLDialogElement>(null);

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
      ref={modalRef}
      className={twMerge(
        clsx(
          'w-screen h-screen max-w-none max-h-none m-0 p-0 border-0 bg-transparent overflow-y-scroll [scrollbar-gutter:stable_both-edges] open:flex justify-center items-center backdrop:bg-black/70 backdrop:backdrop-blur-lg text-sp-gray-700 dark:text-sp-gray-100',
          !fullHeight && 'pt-8 pb-20',
        ),
      )}
      onClick={(e) => {
        if (closeOnBackgroundClick && e.target === e.currentTarget) onClose();
      }}
      aria-modal="true"
      aria-label={label}
    >
      <BlockElement
        className={twMerge(
          clsx(
            'relative my-auto overflow-hidden w-full flex flex-col mx-3 sm:mx-14',
            {
              'backdrop-blur-3xl bg-sp-gray-100/92 dark:bg-sp-gray-900/92 p-6':
                !isPicture,
              'md:w-140 md:mx-auto': isNarrow,
              'h-3/4 md:h-1/2': fullHeight,
            },
            !isNarrow &&
              clsx(
                'md:mx-32 xl:mx-52',
                isPicture ? '2xl:w-325 2xl:mx-auto' : '2xl:w-295 2xl:mx-auto',
              ),
          ),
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
        {children}
      </BlockElement>
    </dialog>,
    document.body,
  );
};

const Modal = dynamic(() => Promise.resolve(ModalInner), { ssr: false });

export default Modal;
