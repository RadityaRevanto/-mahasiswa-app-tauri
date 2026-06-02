import type { Mahasiswa } from "./models/Mahasiswa";
import { Database } from "./db/Database";
import { MahasiswaRepository } from "./db/MahasiswaRepository";

function requireElement<T extends HTMLElement>(
  id: string,
  elementType: { new (): T }
): T {
  const element = document.getElementById(id);

  if (!(element instanceof elementType)) {
    throw new Error(
      `Elemen #${id} tidak ditemukan di index.html`
    );
  }

  return element;
}

const form = requireElement(
  "form-mahasiswa",
  HTMLFormElement
);

const tbody = requireElement(
  "table-body",
  HTMLTableSectionElement
);

const inputSearchNim = requireElement(
  "search-nim",
  HTMLInputElement
);

const btnSearch = requireElement(
  "btn-search",
  HTMLButtonElement
);

const editId = requireElement(
  "edit-id",
  HTMLInputElement
);

const inputNim = requireElement(
  "nim",
  HTMLInputElement
);

const inputNama = requireElement(
  "nama",
  HTMLInputElement
);

const inputJurusan = requireElement(
  "jurusan",
  HTMLInputElement
);

const inputAngkatan = requireElement(
  "angkatan",
  HTMLInputElement
);

const inputIpk = requireElement(
  "ipk",
  HTMLInputElement
);

let repo: MahasiswaRepository;

async function initApp(): Promise<void> {
  const db = await Database.getInstance();

  repo = new MahasiswaRepository(db);

  await loadTable();
}

function fillFormFromButton(
  button: HTMLButtonElement
): void {
  editId.value = button.dataset.id ?? "";
  inputNim.value = button.dataset.nim ?? "";
  inputNama.value = button.dataset.nama ?? "";
  inputJurusan.value = button.dataset.jurusan ?? "";
  inputAngkatan.value =
    button.dataset.angkatan ?? "";
  inputIpk.value = button.dataset.ipk ?? "";
}

async function handleDelete(
  button: HTMLButtonElement
): Promise<void> {
  const id = Number(button.dataset.id);

  if (Number.isNaN(id)) {
    alert(
      "Data mahasiswa gagal dihapus: ID tidak valid."
    );

    return;
  }

  try {
    const deleted = await repo.delete(id);

    if (!deleted) {
      alert(
        "Data tidak ditemukan atau sudah terhapus."
      );

      return;
    }

    resetForm();
    await loadTable();

    alert("Data berhasil dihapus.");
  } catch (error) {
    console.error(
      "Gagal menghapus mahasiswa:",
      error
    );

    alert(
      "Terjadi error saat menghapus data. Cek console."
    );
  }
}

async function loadTable(): Promise<void> {
  const data = await repo.findAll();

  renderTable(data);
}

function renderTable(data: Mahasiswa[]): void {
  tbody.innerHTML = data
    .map(
      (m: Mahasiswa) => `
        <tr>
          <td>${m.nim}</td>
          <td>${m.nama}</td>
          <td>${m.jurusan}</td>
          <td>${m.angkatan}</td>
          <td>${m.ipk}</td>

          <td>
            <button
              type="button"
              class="btn-edit"
              data-id="${m.id}"
              data-nim="${m.nim}"
              data-nama="${m.nama}"
              data-jurusan="${m.jurusan}"
              data-angkatan="${m.angkatan}"
              data-ipk="${m.ipk}"
            >
              Edit
            </button>

            <button
              type="button"
              class="btn-delete"
              data-id="${m.id}"
            >
              Hapus
            </button>
          </td>
        </tr>
      `
    )
    .join("");
}

async function handleTableClick(
  event: MouseEvent
): Promise<void> {
  const target = event.target;

  if (!(target instanceof Element)) {
    return;
  }

  const button = target.closest("button");

  if (!(button instanceof HTMLButtonElement)) {
    return;
  }

  if (button.classList.contains("btn-edit")) {
    fillFormFromButton(button);

    return;
  }

  if (button.classList.contains("btn-delete")) {
    await handleDelete(button);
  }
}

async function handleSearchByNim(): Promise<void> {
  const nim = inputSearchNim.value.trim();

  if (!nim) {
    alert("Masukkan NIM yang ingin dicari.");
    inputSearchNim.focus();

    return;
  }

  const mahasiswa = await repo.findByNim(nim);

  if (!mahasiswa) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6">
          Data mahasiswa dengan NIM ${nim} tidak ditemukan.
        </td>
      </tr>
    `;

    return;
  }

  renderTable([mahasiswa]);
}

form.addEventListener(
  "submit",
  async (e: SubmitEvent) => {
    e.preventDefault();

    const angkatanValue = inputAngkatan.value.trim();

    if (!angkatanValue) {
      alert("Angkatan tidak boleh kosong.");
      inputAngkatan.focus();

      return;
    }

    const angkatan = Number(angkatanValue);

    if (!Number.isFinite(angkatan)) {
      alert("Angkatan harus berupa angka yang valid.");
      inputAngkatan.focus();

      return;
    }

    const payload: Omit<Mahasiswa, "id"> = {
      nim: inputNim.value,
      nama: inputNama.value,
      jurusan: inputJurusan.value,
      angkatan,
      ipk: Number(inputIpk.value),
    };

    if (editId.value) {
      await repo.update(
        Number(editId.value),
        payload
      );
    } else {
      await repo.insert(payload);
    }

    resetForm();
    await loadTable();
  }
);

function resetForm(): void {
  form.reset();
  editId.value = "";
}

document.getElementById("btn-clear")!.onclick =
  resetForm;

tbody.addEventListener(
  "click",
  (event) => {
    void handleTableClick(event);
  }
);

btnSearch.addEventListener(
  "click",
  handleSearchByNim
);

initApp();