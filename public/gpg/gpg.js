"use strict";

const field = id => document.getElementById(id);
const controls = document.querySelectorAll("button,input,textarea");

function statusMessage(message, error = false) {
  field("status").className = error ? "error" : "";
  field("status").textContent = message;
}

async function run(action) {
  controls.forEach(control => control.disabled = true);
  statusMessage("처리 중…");
  try {
    statusMessage(await action());
  } catch (error) {
    statusMessage("처리 실패 · " + error.message, true);
  } finally {
    controls.forEach(control => control.disabled = false);
  }
}

function requireText(id, message) {
  const value = field(id).value;
  if (!value.trim()) throw new Error(message);
  return value;
}

field("cert").oninput = () => field("subject").textContent = "";
for (const input of document.querySelectorAll("[data-target]")) {
  input.onchange = () => run(async () => {
    const file = input.files[0];
    if (!file) return "";
    input.value = "";
    const target = field(input.dataset.target);
    target.value = await file.text();
    target.oninput?.();
    return "파일을 불러왔습니다.";
  });
}

field("sample").onclick = () => {
  if ((field("cert").value || field("key").value) &&
      !confirm("입력한 키를 새 테스트 키로 교체할까요?")) return;
  return run(async () => {
    const pair = await openpgp.generateKey({
      type: "ecc", curve: "curve25519Legacy", userIDs: [{ name: "GPG Demo" }]
    });
    field("cert").value = pair.publicKey;
    field("key").value = pair.privateKey;
    field("password").value = "";
    field("subject").textContent = "";
    if (!field("plain").value) field("plain").value = "안녕하세요, OpenPGP!";
    return "테스트 키를 생성했습니다. 평문을 암호화해 보세요.";
  });
};

field("encrypt").onclick = () => run(async () => {
  const encryptionKeys = await openpgp.readKey({
    armoredKey: requireText("cert", "공개키를 입력하세요.")
  });
  if (encryptionKeys.isPrivate()) throw new Error("공개키만 입력하세요.");
  field("subject").textContent = "지문 " + encryptionKeys.getFingerprint().toUpperCase();
  const message = await openpgp.createMessage({
    text: requireText("plain", "평문을 입력하세요.")
  });
  field("cipher").value = await openpgp.encrypt({ message, encryptionKeys });
  return "암호화했습니다.";
});

field("decrypt").onclick = () => run(async () => {
  const message = await openpgp.readMessage({
    armoredMessage: requireText("cipher", "암호문을 입력하세요.")
  });
  let decryptionKeys = await openpgp.readPrivateKey({
    armoredKey: requireText("key", "개인키를 입력하세요.")
  });
  if (!decryptionKeys.isDecrypted()) {
    decryptionKeys = await openpgp.decryptKey({
      privateKey: decryptionKeys, passphrase: field("password").value
    });
  }
  const { data } = await openpgp.decrypt({ message, decryptionKeys });
  field("plain").value = data;
  return "복호화했습니다.";
});

field("save").onclick = () => run(() => {
  const text = requireText("cipher", "저장할 암호문이 없습니다.");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "application/pgp-encrypted" }));
  link.download = "message.asc";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  return "암호문 다운로드를 시작했습니다.";
});

field("clear").onclick = () => {
  controls.forEach(control => control.value = "");
  field("subject").textContent = "";
  statusMessage("입력을 지웠습니다.");
};

if (!window.openpgp) statusMessage("OpenPGP.js를 불러올 수 없습니다. HTTPS 또는 localhost에서 열어 주세요.", true);

const dgkimPublicKey = `-----BEGIN PGP PUBLIC KEY BLOCK-----

mQENBFjFUPIBCADIJrOriSKHIPu9aGOrC4IME3/qNoGij8glLauJLn83+FpVxWY1
gsCdCjvbzlP1+DLUmFylr3QF3Gm3/qdqCRApWuBtFyRZj9tqV9xvWyFvJQr+5+rq
6H/4JywF2H9NKH5vO9YiiHBB7EUyBiJcArC91eRpYpmOx8BLR9iq3BHNb5X/VYwo
Jf9o8EOqiID74TqRkXF9VJR0T6bmbVb3MPkZf8+nHlsGmPvA3JHtGt17uQLUzwJF
OgYXkIa42YXGY0FQtWsnHRiZn1ZvpzzqT8vBqY+lTQTH2VwfCNjQCmMiG8JCD43d
QsgXkfDX7GPbE0QfnFCNhD74F3r2coTlGo4HABEBAAG0JURlb2tnb24gS2ltIChk
Z2tpbSkgPGRna2ltQGRna2ltLm5ldD6JATgEEwECACIFAljFUPICGwMGCwkIBwMC
BhUIAgkKCwQWAgMBAh4BAheAAAoJELdMEZ4K32Q4ywQH/ilc3Vd84dSHb2Hzj7Ue
Y4zSLlUViUPG3LjvS2BdQvXNDCbCfF9pAYyyhbfgjdBDzWFsCY1F2erSSxmQ4c2l
Jk2NFb1Td2AA00wh8Dz7KAy8n3X0mwH9lL8lI6MDacZmY7RCsZOxyysnQVcJu0oX
INrsuqWSDmq3192gvOYc3xr4YQ3NArKXGa/JrY1X+Sn/zTBu+pCGKwHGPRwrF+H8
AELrQvu5jGCKBfLYY622GDxDuxPZDE+Bkxu0QFBEmvknwsDPXG/45qQ2mOYEKgcr
oYdicOQuHkiSY73pP5V8D6oZGLzR+bq9sG8eb21TYb0m6kca+dnvRYHhom8Qg9b5
O2a5AQ0EWMVQ8gEIAOldA88FopMm6VlGgRonCMUN/+wRp3FNUx/3D8kTrmUfVCX0
e5s5j+qxBbZx3G/73nxdsYZOg6ccCA12frBzJbLzlmPhMyzatzK8jqKWgrxpJetv
r9nsHLdqOQO0QICuhteSxYZh41pSz4eU219eBuGO1UVgXLUFL95Fb/MI5gScJ6YQ
xO+52IIZRDU+5P44H8n8Jmu/HzAx2ao71f4KhWbSi+vI/rrT+ph4E9u4f5XL2ZiI
KCA2v5oq6LJ1va8LV69OEsGzx/hIjN+Aecdel8Tl9rwoT2RhrubpZdS24wDheBX0
h1pZetirHcySZgsNcqa5BdKA2Dyex1xWWdVGgEMAEQEAAYkBHwQYAQIACQUCWMVQ
8gIbDAAKCRC3TBGeCt9kOAyICACtbDSM3cyFlOV8bF72sf0wt8F+lYmVcqYlAg4z
D61Bn5OfXbfwksfN2xvQZOGrGgOkG/0bYXdjZCqvj1rGd/xDS1g2SeVtOLNrHXzi
BCfHtua7f7EThiDZYjFmk2ZHIkI8OAG+AhrGtQwDXl+6nhPj8XuhpIdWQbbpgRCu
AZLS86Dbs7+cVFajnNTW9AdqzOP5olZtEiYvTvWUGsekjAYaZktOOMt8Y6qTTLfi
TlZQtJW/LU4Y5eZcP3DqYLTWP/3ekLNr+oH7r1swEPZAdQBj4PV7vT3hBARYvSzX
UmPrsIzWMO0JePCzInnC7/mcb55AgdjFLmMQ3GgO3AUt7+Wp
=I/h3
-----END PGP PUBLIC KEY BLOCK-----`;

field("dgkim").onclick = () => run(async () => {
  const key = await openpgp.readKey({ armoredKey: dgkimPublicKey });
  field("cert").value = dgkimPublicKey;
  field("subject").textContent = "지문 " + key.getFingerprint().toUpperCase();
  return "dgkim 공개키를 불러왔습니다. 복호화에는 dgkim의 개인키가 필요합니다.";
});
