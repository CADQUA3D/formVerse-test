import {
  WhatsappLogo,
  PaperPlaneTilt,
  YoutubeLogo,
} from "@phosphor-icons/react";
import logo from "@/assets/landing/logo.png";

export function Footer() {
  return (
    <footer className="relative bg-[#0D0D0D] rounded-t-[80px] py-8 px-40 flex flex-col justify-between gap-40 subheadingfont">
      <div className="flex flex-row justify-between">
        <div className="flex flex-col items-start gap-4">
          <div className="flex flex-row items-center gap-1">
            <img
              src={logo}
              alt="FormVerse Logo"
              className="size-10 transition-transform duration-200 group-hover:scale-105"
            />
            <span className="text-[20px] font-bold bg-gradient-to-r from-[#ffffff] to-[#6433dd] bg-clip-text text-transparent">
              FORMVERSE
            </span>
          </div>
        </div>

        <div className="flex flex-row gap-10">
          <div className="flex flex-col gap-4">
            <div className="text-[#8F8E8A]">SERVICES</div>
            <div className="flex flex-col gap-2">
              <span>Test to 3D</span>
              <span>Image to 3D</span>
              <span>3D Printing and delivery</span>
              <span>3D Licensing</span>
            </div>
          </div>
          <div className="flex flex-col gap-4">
            <div className="text-[#8F8E8A]">ABOUT US</div>
            <div className="flex flex-col gap-2">
              <span>Experts</span>
              <span>Pricing</span>
              <span>News</span>
              <span>About</span>
              <span>Contacts</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-row justify-between w-full text-[#8F8E8A]">
        <div>© 2023 — Copyright</div>
        <div>Privacy</div>
      </div>

      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 bg-[#272725] rounded-lg flex flex-row gap-6 px-5 py-2 items-center">
        <WhatsappLogo size={24} />
        <PaperPlaneTilt size={24} />
        <div className="w-[1px] h-6 bg-[#565551]" />
        <YoutubeLogo size={24} />
      </div>
    </footer>
  );
}
