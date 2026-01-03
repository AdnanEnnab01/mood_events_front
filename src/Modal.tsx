import { createPortal } from "react-dom";
import { useEffect } from "react";

type ModalProps = {
  children: React.ReactNode;
  onClose?: () => void;
  maxWidth?: string;
  maxHeight?: string;
};

export default function Modal({ children, onClose, maxWidth, maxHeight }: ModalProps) {
  useEffect(() => {
    // Prevent body scroll when modal is open
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, []);

  return createPortal(
    <div 
      className="modal-overlay" 
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 99999,
        padding: '1.5rem',
        animation: 'fadeIn 0.2s ease-out'
      }}
    >
      <div 
        className="modal-content" 
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: maxWidth || '500px',
          maxHeight: maxHeight || 'auto',
          overflowY: maxHeight ? 'auto' : 'visible'
        }}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}



