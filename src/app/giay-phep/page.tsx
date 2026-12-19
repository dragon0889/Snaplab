import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SectionLabel } from "@/components/ui/section-label";
import { Surface } from "@/components/ui/surface";

export const metadata: Metadata = {
  title: "Giấy phép & ghi công · SnapLab",
  description: "Nguồn của các mô hình khối lắp ghép 3D và các nhãn hiệu được nhắc tới trong SnapLab",
};

const LINK = "font-bold underline underline-offset-2 hover:text-ink-soft";

/** Credits required by the licences of the material SnapLab redistributes (see docs/ldraw-pipeline.md). */
export default function LicensesPage() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-4 py-8">
      <Link href="/lessons" className="flex w-fit items-center gap-2 text-sm font-bold text-ink-soft hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Về danh sách bài
      </Link>

      <header>
        <h1 className="font-display text-4xl font-extrabold leading-tight">Giấy phép &amp; ghi công</h1>
        <p className="mt-2 text-[15px] font-medium text-ink-soft">
          SnapLab dùng một số tài nguyên của cộng đồng. Trang này ghi lại nguồn và giấy phép của chúng.
        </p>
      </header>

      <Surface as="section" className="flex flex-col gap-3 p-6">
        <SectionLabel>Chi tiết khối lắp ghép 3D</SectionLabel>
        <p className="text-[15px]">
          Các mô hình 3D ở bước “Lắp ráp 3D” được dựng từ <strong>LDraw™ Parts Library</strong>, thư viện chi tiết mở do
          cộng đồng <a className={LINK} href="https://www.ldraw.org" target="_blank" rel="noopener noreferrer">LDraw.org</a>{" "}
          đóng góp và duy trì.
        </p>
        <p className="text-[15px]">
          Thư viện được cấp phép theo{" "}
          <a className={LINK} href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noopener noreferrer">
            Creative Commons Attribution 2.0
          </a>{" "}
          (các phiên bản cũ) và{" "}
          <a className={LINK} href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">
            Creative Commons Attribution 4.0
          </a>{" "}
          (các phiên bản mới). Thông tin pháp lý đầy đủ có tại{" "}
          <a className={LINK} href="https://www.ldraw.org/legal-info.html" target="_blank" rel="noopener noreferrer">
            trang pháp lý của LDraw.org
          </a>
          .
        </p>
        <p className="text-[15px] text-ink-soft">
          Thay đổi của SnapLab: gộp các chi tiết cần dùng vào một tệp để chạy trên trình duyệt và chuẩn hoá tên tham chiếu
          về chữ thường. Hình dạng của từng chi tiết được giữ nguyên.
        </p>
      </Surface>

      <Surface as="section" className="flex flex-col gap-3 p-6">
        <SectionLabel>Hướng dẫn cơ bản</SectionLabel>
        <p className="text-[15px]">
          Các bài trong nhóm “Hướng dẫn cơ bản” được SnapLab viết lại bằng tiếng Việt, dựa trên ý tưởng của giáo án trên{" "}
          <a className={LINK} href="https://microbit.org/teach/lessons/" target="_blank" rel="noopener noreferrer">microbit.org</a>
          {" "}của Micro:bit Educational Foundation.
        </p>
        <p className="text-[15px]">
          Nội dung gốc được cấp phép theo{" "}
          <a className={LINK} href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">
            Creative Commons Attribution-ShareAlike 4.0
          </a>
          . SnapLab đã đổi cách trình bày, thêm mô phỏng tương tác và gợi ý riêng, và chia sẻ lại phần bài giảng này theo cùng giấy phép.
        </p>
      </Surface>

      <Surface as="section" className="flex flex-col gap-3 p-6">
        <SectionLabel>Các dự án với microbit</SectionLabel>
        <p className="text-[15px]">
          Phần lớn các dự án được SnapLab viết lại bằng tiếng Việt từ mục Projects, Science và CreateAI của{" "}
          <a className={LINK} href="https://makecode.microbit.org/projects" target="_blank" rel="noopener noreferrer">
            Microsoft MakeCode cho micro:bit
          </a>
          : sâu đo, robot hộp sữa, kỳ lân robot, quái vật uống sữa, thanh chắn tàu hỏa, cổng bấm giờ, máy đo độ ẩm đất, máy
          tưới cây, ba thể của nước và huấn luyện viên thể thao AI. Tài liệu gốc nằm trong kho{" "}
          <a className={LINK} href="https://github.com/microsoft/pxt-microbit" target="_blank" rel="noopener noreferrer">
            microsoft/pxt-microbit
          </a>
          , cấp phép theo The MIT License, Copyright (c) Microsoft Corporation.
        </p>
        <p className="text-[15px]">
          Dự án “Robot cù lét Ticklebot” dựa trên{" "}
          <a className={LINK} href="https://www.jasmineflorentine.com/ticklebot" target="_blank" rel="noopener noreferrer">
            Ticklebot
          </a>{" "}
          của Jasmine Florentine, cấp phép theo{" "}
          <a className={LINK} href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener noreferrer">
            Creative Commons Attribution-NonCommercial-ShareAlike 4.0
          </a>
          . Bài này chỉ dùng cho mục đích phi thương mại và được chia sẻ lại theo cùng giấy phép.
        </p>
        <p className="text-[15px]">
          Dự án “Bạch tuộc Octobot nhảy múa” dựa trên hướng dẫn{" "}
          <a className={LINK} href="https://learn.browndoggadgets.com/Guide/Octobot/306" target="_blank" rel="noopener noreferrer">
            Octobot
          </a>{" "}
          của Jasmine Florentine trên trang học liệu của Brown Dog Gadgets.
        </p>
        <p className="text-[15px] text-ink-soft">
          Thay đổi của SnapLab: viết lại nội dung, đổi cách nối dây cho phù hợp, thêm mô phỏng tương tác, điều kiện hoàn
          thành và gợi ý riêng. Ở bài huấn luyện viên AI, mô phỏng thay mô hình CreateAI bằng các nút chọn động tác.
        </p>
      </Surface>

      <Surface as="section" className="flex flex-col gap-3 p-6">
        <SectionLabel>Nhãn hiệu</SectionLabel>
        <p className="text-[15px]">
          LEGO® là nhãn hiệu của LEGO Group. SnapLab là dự án độc lập, không liên kết với, không được tài trợ hay xác nhận
          bởi LEGO Group.
        </p>
        <p className="text-[15px]">LDraw™ là nhãn hiệu thuộc quyền sở hữu và được cấp phép bởi Estate of James Jessiman.</p>
        <p className="text-[15px]">
          Microsoft MakeCode là nhãn hiệu của Microsoft Corporation. micro:bit là nhãn hiệu của Micro:bit Educational
          Foundation. Crazy Circuits là nhãn hiệu của Brown Dog Gadgets. SnapLab không liên kết với các tổ chức này.
        </p>
      </Surface>
    </main>
  );
}
