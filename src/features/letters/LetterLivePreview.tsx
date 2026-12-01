import { LETTER_TYPES, formatLampiranLabel } from '../../lib/lettersModel';
import type { LetterAttachmentInput, LetterType } from '../../types/domain';

interface LetterLivePreviewProps {
  letterType: LetterType;
  nama: string;
  nim: string;
  fakultas: string;
  programStudi: string;
  cleanedRoles: string[];
  tujuanSurat: string;
  namaKompetisi: string;
  tanggalKompetisi: string;
  namaKegiatanIzin: string;
  tanggalKegiatanIzin: string;
  attachment: LetterAttachmentInput | null;
}

function PreviewValue({ value, placeholder }: { value: string; placeholder: string }) {
  const trimmed = value.trim();
  if (trimmed) {
    return <strong className="font-semibold text-ink">{trimmed}</strong>;
  }
  return (
    <span className="rounded-[3px] bg-navy/8 px-1 py-0.5 font-semibold text-navy">{placeholder}</span>
  );
}

export function LetterLivePreview({
  letterType,
  nama,
  nim,
  fakultas,
  programStudi,
  cleanedRoles,
  tujuanSurat,
  namaKompetisi,
  tanggalKompetisi,
  namaKegiatanIzin,
  tanggalKegiatanIzin,
  attachment
}: LetterLivePreviewProps) {
  const meta = LETTER_TYPES[letterType];

  return (
    <aside
      aria-label="Live document preview"
      className="rounded-[8px] border border-navy/15 bg-cream p-4 sm:p-5 lg:sticky lg:top-24"
    >
      <div className="mb-3 flex items-center justify-between text-xs font-semibold text-navy">
        <span>Live Document Preview</span>
        <span className="font-mono text-[11px] font-medium text-ink-muted">Draft &middot; A4</span>
      </div>

      <div className="rounded-[4px] border border-navy/20 bg-white px-5 py-5 font-['Times_New_Roman',Georgia,serif] text-[11.5px] leading-[1.48] text-ink shadow-[0_14px_28px_-18px_rgba(20,35,74,0.28)] sm:px-6 sm:py-6">
        {/* Kop Surat Mini Banner */}
        <div className="mb-3 flex items-center justify-between border-b-2 border-navy pb-2">
          <div>
            <strong className="block text-[11px] tracking-[0.04em] text-navy">
              GANESHA MODEL UNITED NATIONS CLUB ITB
            </strong>
            <span className="font-sans text-[9px] text-ink-muted">
              Sekretariat GMUNC ITB &middot; Bandung
            </span>
          </div>
          <span className="font-sans text-[9px] font-bold text-navy">KOP SURAT</span>
        </div>

        <div className="mb-1.5 text-right">
          Bandung,{' '}
          <span className="rounded-[3px] bg-navy/8 px-1 py-0.5 font-semibold text-navy">
            [Approval Date]
          </span>
        </div>

        <div className="mb-3 space-y-0.5">
          <div>
            No &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;:{' '}
            <PreviewValue value="" placeholder="246/XI/EXT/GMUNC/2026" />
          </div>
          <div>Perihal &nbsp;: {meta.perihal}</div>
          <div>
            Lampiran : {letterType === 'izin' ? formatLampiranLabel(attachment ? 1 : 0) : '-'}
          </div>
        </div>

        {letterType !== 'izin' ? (
          <>
            <p className="mt-0 mb-2.5">
              Kepada Yth.
              <br />
              Direktorat Kemahasiswaan Institut Teknologi Bandung
              <br />
              di tempat
            </p>
            <p className="mt-0 mb-1.5">
              Dengan surat ini, unit kegiatan mahasiswa Ganesha Model United Nations Club
              menerangkan bahwa:
            </p>
            <div className="mb-2 space-y-0.5 pl-4">
              <div>
                Nama &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;:{' '}
                <PreviewValue value={nama} placeholder="[Full Name]" />
              </div>
              <div>
                NIM &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;:{' '}
                <PreviewValue value={nim} placeholder="[NIM]" />
              </div>
              <div>
                Fakultas &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;:{' '}
                <PreviewValue value={fakultas} placeholder="[Faculty]" />
              </div>
              <div>
                Program Studi :{' '}
                <PreviewValue value={programStudi} placeholder="[Study Program]" />
              </div>
            </div>
            <p className="mt-0 mb-1.5">
              benar terdaftar sebagai anggota Ganesha Model United Nations Club (GMUNC) Institut
              Teknologi Bandung dan berpartisipasi aktif sebagai:
            </p>
            <div className="mb-2.5 pl-5">
              {cleanedRoles.length > 0 ? (
                cleanedRoles.map((roleText, idx) => (
                  <div key={idx}>
                    {idx + 1}. {roleText}
                  </div>
                ))
              ) : (
                <PreviewValue value="" placeholder="1. [Current / Past GMUNC Role]" />
              )}
            </div>
            <p className="mt-0 mb-4">
              Demikian surat keterangan ini dibuat agar dapat digunakan sebagaimana mestinya.
            </p>
            <div className="flex justify-end text-center">
              <div className="w-[52%]">
                Hormat kami,
                <br />
                <i>Secretary General</i> of Ganesha MUN Club
                <div className="my-2 font-sans text-[9px] italic text-zinc-400">
                  [SecGen Signature + GMUNC Stamp]
                </div>
                <u className="font-bold">Christian Wilfredo Pakpahan</u>
                <br />
                NIM 18224038
              </div>
            </div>
          </>
        ) : (
          <>
            <p className="mt-0 mb-2.5">
              Kepada Yth.
              <br />
              <PreviewValue value={tujuanSurat} placeholder="[Organizing Committee]" />
              <br />
              di tempat
            </p>
            <p className="mt-0 mb-1.5">Dengan hormat,</p>
            <p className="mt-0 mb-2 text-justify">
              Sehubungan dengan keterlibatan delegasi Ganesha Model United Nations Club ITB (GMUNC
              ITB) pada <strong>Kompetisi Perlombaan Model United Nations (MUN)</strong>, yaitu{' '}
              <strong>
                <PreviewValue value={namaKompetisi} placeholder="[MUN Competition]" />
              </strong>{' '}
              yang akan dilaksanakan pada tanggal{' '}
              <strong>
                <PreviewValue value={tanggalKompetisi} placeholder="[Competition Dates]" />
              </strong>
              , kami selaku pengurus GMUNC memohon izin untuk anggota kami:
            </p>
            <div className="mb-2 space-y-0.5 pl-4">
              <div>
                Nama &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;:{' '}
                <PreviewValue value={nama} placeholder="[Full Name]" />
              </div>
              <div>
                NIM &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;:{' '}
                <PreviewValue value={nim} placeholder="[NIM]" />
              </div>
              <div>
                Program Studi :{' '}
                <PreviewValue value={programStudi} placeholder="[Study Program]" />
              </div>
            </div>
            <p className="mt-0 mb-2 text-justify">
              Sebagai peserta dari{' '}
              <PreviewValue value={namaKompetisi} placeholder="[MUN Competition]" />, mohon
              diizinkan untuk tidak mengikuti{' '}
              <PreviewValue value={namaKegiatanIzin} placeholder="[Excused Activity]" /> pada{' '}
              <PreviewValue value={tanggalKegiatanIzin} placeholder="[Excused Date]" /> dikarenakan
              menjadi peserta pada lomba tersebut.
            </p>
            <p className="mt-0 mb-4">
              Demikian surat permohonan izin tidak hadir kegiatan ini kami sampaikan. Atas perhatian
              dan izin yang diberikan, kami ucapkan terima kasih.
            </p>
            <div className="flex justify-between gap-2 text-center text-[10.5px]">
              <div className="w-[48%]">
                Mengetahui,
                <br />
                Ketua Divisi Academics Ganesha MUN Club
                <div className="my-2 font-sans text-[9px] italic text-zinc-400">
                  [Kadiv Signature]
                </div>
                <u className="font-bold">Samuel Lorenzo Simanjuntak</u>
                <br />
                NIM 13424084
              </div>
              <div className="w-[48%]">
                Hormat kami,
                <br />
                <i>Secretary General</i> of Ganesha MUN Club
                <div className="my-2 font-sans text-[9px] italic text-zinc-400">
                  [SecGen Signature + Stamp]
                </div>
                <u className="font-bold">Christian Wilfredo Pakpahan</u>
                <br />
                NIM 18224038
              </div>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
