// Keep image blobs separate from the small text records in localStorage.
function photoTransaction(mode, operation) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("daily-calendar-photos", 1);
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore("photos", {
        keyPath: "id", autoIncrement: true
      });
      store.createIndex("day", "day");
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      try {
        const transaction = db.transaction("photos", mode);
        transaction.onabort = () => reject(transaction.error);
        const result = operation(transaction.objectStore("photos"));
        transaction.oncomplete = () => resolve(result?.result);
      } catch (error) {
        reject(error);
      } finally {
        db.close();
      }
    };
  });
}

function readPhotos(day) {
  return photoTransaction("readonly", store => store.index("day").getAll(day));
}

async function addPhotos(day, files) {
  // Validate the whole selection before storing it as a single batch.
  for (const file of files) {
    const image = new Image();
    image.src = URL.createObjectURL(file);
    try {
      await image.decode();
    } finally {
      URL.revokeObjectURL(image.src);
    }
  }
  await photoTransaction("readwrite", store => {
    for (const file of files) store.add({ day, file });
  });
}

function deletePhoto(id) {
  return photoTransaction("readwrite", store => store.delete(id));
}

const gallery = document.getElementById("photos");
const viewer = document.getElementById("viewer");
const choosePhoto = document.getElementById("choose-photo");
const picker = document.getElementById("photo-files");
const photoStatus = document.getElementById("photo-status");
let activeDay;
let loadVersion = 0;

function photoTile({ id, day, file }, number) {
  const tile = document.createElement("div");
  const open = document.createElement("button");
  const image = document.createElement("img");
  image.alt = "查看心情图片 " + number;
  image.src = URL.createObjectURL(file);
  image.loading = "lazy";
  open.append(image);
  open.onclick = () => {
    viewer.querySelector("img").src = image.src;
    viewer.showModal();
  };

  const remove = document.createElement("button");
  remove.className = "remove-photo";
  remove.textContent = "×";
  remove.setAttribute("aria-label", "删除心情图片 " + number);
  remove.onclick = async () => {
    if (!confirm("删除这张心情图片？")) return;
    try {
      await deletePhoto(id);
      if (activeDay === day) showPhotos(day);
    } catch {
      photoStatus.textContent = day + " 图片删除失败，请重试";
    }
  };
  tile.append(open, remove);
  return tile;
}

async function showPhotos(day) {
  activeDay = day;
  const version = ++loadVersion;
  viewer.close();
  viewer.querySelector("img").removeAttribute("src");
  for (const image of gallery.querySelectorAll("img")) URL.revokeObjectURL(image.src);
  gallery.replaceChildren();
  photoStatus.textContent = "";
  try {
    const photos = await readPhotos(day);
    if (version !== loadVersion) return;
    photos.forEach((photo, index) => gallery.append(photoTile(photo, index + 1)));
  } catch {
    if (version === loadVersion) photoStatus.textContent = "无法读取本地图片";
  }
}

choosePhoto.onclick = () => picker.click();
picker.onchange = async () => {
  const day = activeDay;
  const files = Array.from(picker.files);
  picker.value = "";
  if (!files.length) return;
  choosePhoto.disabled = true;
  choosePhoto.textContent = "保存中…";
  try {
    await addPhotos(day, files);
    if (activeDay === day) showPhotos(day);
  } catch (error) {
    photoStatus.textContent = day + (error.name === "EncodingError"
      ? " 图片无法打开，请重新选择"
      : " 图片保存失败，请检查浏览器存储空间");
  } finally {
    choosePhoto.disabled = false;
    choosePhoto.textContent = "＋ 添加图片";
  }
};
