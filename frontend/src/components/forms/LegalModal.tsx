import { Modal } from "../common/Modal";

interface LegalModalProps {
  open: boolean;
  onClose: () => void;
}

/** Short prototype policy note so the footer links lead somewhere real. */
export function LegalModal({ open, onClose }: LegalModalProps) {
  return (
    <Modal open={open} onClose={onClose} eyebrow="Legal" title="Prototype privacy & terms">
      <div className="legal">
        <p>
          This DILP site is an independent proposal prototype created for Cedars
          Productivity Centre. It is not an official DILP product and does not represent a
          live enrolment service.
        </p>
        <p>
          No personal data is transmitted or stored on a server. Form entries stay in your
          browser for the current session only, and no cookies or analytics are used.
        </p>
        <p>
          Programme names, tracks and imagery are illustrative. Final programme terms will
          be published by Cedars Productivity Centre before enrolment opens.
        </p>
      </div>
    </Modal>
  );
}
