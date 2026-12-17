import { redirect } from "next/navigation";
import { ASSISTANCE_RATE, assistanceAccess, assistanceCells, assistanceDateFormat, assistanceHeaders, assistanceMonth, loadAssistanceReport, type AssistanceChannel } from "@/lib/courier-assistance";
import styles from "./courier-assistance.module.css";

const rupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
const pages = { pwa: "/pwa/kurir-perbantuan", admin: "/dashboard/ops-desk/kurir-perbantuan" };
const messages: Record<string, string> = {
  saved: "Rekap paket sukses tersimpan.",
  duplicate: "ID ini sudah memiliki rekap pada tanggal tersebut. Periksa catatan yang sudah ada sebelum memasukkan ulang.",
  invalid: "Periksa tanggal, identitas kurir, leader, dan jumlah paket sukses.",
  unavailable: "Catatan belum tersimpan. Coba lagi.",
  courier_saved: "Kurir Frelance ditambahkan dan sudah tersedia di pilihan ID.",
  courier_duplicate: "TGR ID tersebut sudah terdaftar.",
  courier_invalid: "Lengkapi TGR ID, nama Orion, nama sistem, dan zona.",
  courier_unavailable: "Kurir belum dapat ditambahkan. Coba lagi.",
};

export async function CourierAssistance({ channel, month, status, page }: { channel: AssistanceChannel; month?: string; status?: string; page?: string }) {
  const access = await assistanceAccess(channel);
  if (!access) redirect(channel === "pwa" ? "/pwa" : "/dashboard");
  const today = assistanceDateFormat.format(new Date());
  const period = assistanceMonth(month);
  const path = pages[channel];

  async function save(form: FormData) {
    "use server";
    const access = await assistanceAccess(channel);
    if (!access?.db) redirect(path);
    const field = (key: string) => String(form.get(key) ?? "").trim();
    const work_date = field("date"), tgr_id = field("id"), nik = field("nik"), worker_name = field("name"), leader = field("leader");
    const successful = Number(field("successful"));
    const parsedDate = new Date(work_date + "T00:00:00Z");
    if (!/^20\d{2}-\d{2}-\d{2}$/.test(work_date) || !Number.isFinite(parsedDate.valueOf()) || parsedDate.toISOString().slice(0, 10) !== work_date ||
      work_date > assistanceDateFormat.format(new Date()) || !/^TGRFL\d{3}$/.test(tgr_id) || !nik || nik.length > 30 ||
      !worker_name || worker_name.length > 120 || !leader || leader.length > 120 ||
      !Number.isInteger(successful) || successful < 1 || successful > 100000) redirect(path + "?status=invalid");
    const { error } = await access.db.from("ops_assistance_deliveries").insert({
      work_date, tgr_id, nik, worker_name, leader, successful, recorded_by: access.session.email,
    });
    const result = !error ? "saved" : error.code === "23505" ? "duplicate" : error.code === "23503" ? "invalid" : "unavailable";
    redirect(path + "?month=" + work_date.slice(0, 7) + "&status=" + result);
  }

  async function addCourier(form: FormData) {
    "use server";
    const access = await assistanceAccess("admin");
    if (!access?.db) redirect(pages.admin);
    const field = (name: string) => String(form.get(name) ?? "").trim();
    const tgr_id = field("id").toUpperCase();
    const orion_name = field("orion");
    const system_name = field("system");
    const zone = field("zone").toUpperCase();
    const returnTo = pages.admin + "?month=" + period + "&status=";
    if (!/^TGRFL\d{3}$/.test(tgr_id) || !orion_name || orion_name.length > 120 ||
        !system_name || system_name.length > 120 || !zone || zone.length > 30) {
      redirect(returnTo + "courier_invalid");
    }
    const { error } = await access.db.from("ops_assistance_couriers").insert({ tgr_id, orion_name, system_name, zone });
    redirect(returnTo + (!error ? "courier_saved" : error.code === "23505" ? "courier_duplicate" : "courier_unavailable"));
  }

  if (!access.db) return <p>Modul Kurir Perbantuan memerlukan konfigurasi penyimpanan server.</p>;
  const [couriers, report] = await Promise.all([
    access.db.from("ops_assistance_couriers").select("tgr_id,system_name").order("tgr_id"),
    channel === "admin" ? loadAssistanceReport(access.db, period) : [],
  ]);
  if (couriers.error || !report) return <p role="alert">Data Kurir Perbantuan belum dapat dimuat.</p>;
  const pageSize = 10;
  const pagesCount = Math.max(1, Math.ceil(report.length / pageSize));
  const requestedPage = typeof page === "string" && /^\d+$/.test(page) ? Number(page) : 1;
  const currentPage = Math.min(pagesCount, Math.max(1, requestedPage));
  const offset = (currentPage - 1) * pageSize;
  const rows = report.slice(offset, offset + pageSize);
  const total = report.reduce((sum, row) => sum + row.successful * row.rate, 0);
  const pageLink = (next: number) => path + "?month=" + period + "&page=" + next;
  return <section className={channel === "pwa" ? styles.module + " " + styles.mobile : styles.module}>
    <h1>Frelance</h1>
    {typeof status === "string" && Object.hasOwn(messages, status) && <p className={styles.notice} role={(status === "saved" || status === "courier_saved") ? "status" : "alert"}>{messages[status]}</p>}
    {channel === "admin" && <details className={styles.card} open={typeof status === "string" && status.startsWith("courier_")}>
      <summary className={styles.summary}>Tambah kurir Frelance</summary>
      <form action={addCourier} className={styles.form}>
        <label>TGR ID<input name="id" placeholder="TGRFL049" pattern="[Tt][Gg][Rr][Ff][Ll][0-9]{3}" maxLength={8} required/></label>
        <label>Nama Orion<input name="orion" placeholder="BANKING [FL06]" maxLength={120} required/></label>
        <label>Nama sistem<input name="system" placeholder="LEGUTI FL06" maxLength={120} required/></label>
        <label>Zona aktif SCA<input name="zone" placeholder="TGR493" maxLength={30} required/></label>
        <button type="submit">Simpan kurir</button>
      </form>
    </details>}
    <section className={styles.card}><h2>Input paket sukses</h2>{channel === "admin" && <p className={styles.rate}>Tarif {rupiah.format(ASSISTANCE_RATE)} per paket sukses</p>}<form action={save} className={styles.form}>
      <label>Tanggal<input name="date" type="date" required defaultValue={today} max={today}/></label>
      <label>ID kurir<select name="id" required defaultValue=""><option value="" disabled>Pilih ID kurir</option>
        {couriers.data?.map(courier => <option key={courier.tgr_id} value={courier.tgr_id}>{courier.tgr_id} · {courier.system_name}</option>)}
      </select></label>
      <label>NIK<input name="nik" placeholder="Masukkan NIK" required maxLength={30}/></label>
      <label>Nama asli<input name="name" placeholder="Nama asli kurir" required maxLength={120}/></label>
      <label>Paket sukses<input name="successful" type="number" inputMode="numeric" placeholder="Jumlah paket" required min={1} max={100000} step={1}/></label>
      <label>Leader<input name="leader" placeholder="Nama leader" required maxLength={120}/></label>
      <button type="submit">Simpan paket sukses</button>
    </form>
    </section>{channel === "admin" && <section className={styles.card}><h2>Rekap paket sukses</h2>
    <form className={styles.filter}>
      <label>Bulan rekap<input type="month" name="month" defaultValue={period} required/></label>
      <button type="submit">Tampilkan</button>{report.length > 0 && <a className={styles.action} href={"/api/courier-assistance/export?month=" + period}>Unduh Excel</a>}
    </form>
    {rows.length ? <div className={styles.scroll} tabIndex={0} aria-label="Tabel rekap kurir perbantuan"><table role="table">
      <thead role="rowgroup"><tr role="row">{assistanceHeaders.map(title => <th role="columnheader" key={title} scope="col">{title}</th>)}</tr></thead>
      <tbody role="rowgroup">{rows.map((row, index) => <tr role="row" key={row.work_date + row.tgr_id}>{assistanceCells(row, offset + index + 1).map((value, column) => <td role="cell" key={assistanceHeaders[column]}>{value}</td>)}</tr>)}</tbody>
    </table></div> : <p className={styles.empty}>Belum ada catatan pada bulan ini.</p>}
    {pagesCount > 1 && <nav className={styles.pagination} aria-label="Halaman rekap Frelance">
      {currentPage > 1 && <a className={styles.action} href={pageLink(currentPage - 1)}>Sebelumnya</a>}
      <span>Halaman {currentPage} dari {pagesCount}</span>
      {currentPage < pagesCount && <a className={styles.action} href={pageLink(currentPage + 1)}>Selanjutnya</a>}
    </nav>}
    <p className={styles.total}><span>Total bayaran</span><strong>{rupiah.format(total)}</strong></p></section>}
  </section>;
}
