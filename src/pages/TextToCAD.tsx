import { Footer } from "@/components/footer";
import UploadPromptToCAD from "@/components/promptToCAD/UploadPromptToCAD";
import { Navbar } from "@/components/navbar";

const TextToCAD = () => {
  return (
    <>
      <Navbar />
      <UploadPromptToCAD />
      <Footer />
    </>
  );
};

export default TextToCAD;
