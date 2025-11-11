import SecondaryButton from "@/components/common/SecondaryButton";
import { Modal } from "antd";
import { X } from "lucide-react";

export default function Purchase({ isOpen, onClose }) {
  return (
    <Modal
      open={isOpen}
      onCancel={onClose}
      footer={null}
      closable={false}
      centered
      width={550}
      zIndex={1001}
      styles={{
        content: {
          backgroundColor: "#02132C",
          padding: "2rem",
          borderRadius: "20px",
        },
        mask: {
          backgroundColor: "rgba(0, 0, 0, 0.7)",
        },
      }}
    >
      <div className="flex flex-col gap-6 text-white text-center">
        <div className="relative flex items-center justify-center w-full">
          <h2 className="text-[14px] font-bold text-center w-full">
            Purchase via Email
          </h2>
          <button
            onClick={onClose}
            className="absolute right-0 text-gray-400 hover:text-white transition cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <p className="text-[#ffffff]/60 text-[14px] font-bold">
          Currently we’re handling all our orders via E-mail. Our team will
          contact you as soon as they receive this message.
        </p>

        <div className="flex justify-center">
          <div className="bg-[#D9D9D9]/10 rounded-[8px] py-3 px-8 text-[12px] font-normal">
            Hey, I want to purchase this model
          </div>
        </div>

        <div className="flex justify-center">
          <SecondaryButton className="w-48">Send</SecondaryButton>
        </div>
      </div>
    </Modal>
  );
}
