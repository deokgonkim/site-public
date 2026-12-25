'use strict';

const sample = `
-----BEGIN CERTIFICATE-----
MIIFwjCCBCqgAwIBAgIRAPees6ELBezNa0IMwz1ED+EwDQYJKoZIhvcNAQELBQAw
WDELMAkGA1UEBhMCR0IxGDAWBgNVBAoTD1NlY3RpZ28gTGltaXRlZDEvMC0GA1UE
AxMmU2VjdGlnbyBQdWJsaWMgRW1haWwgUHJvdGVjdGlvbiBDQSBSMzYwHhcNMjYx
MjI1MDAwMDAwWhcNMjcxMjI1MjM1OTU5WjAgMR4wHAYJKoZIhvcNAQkBFg9kZ2tp
bUBkZ2tpbS5uZXQwggGiMA0GCSqGSIb3DQEBAQUAA4IBjwAwggGKAoIBgQC1hliK
xdYgIWi884UNZn474ag4jgWCaEpfraF86GZuNJNN4I4shlBjo/0zdYQJwfN/otLo
17551NPPUoHkYnWcIxUkbz+35j0mha9rCzxNI0pK5QQIoccnt8Ym+Wwwlh3u6G5k
zaGkQuESSq572i5Or5usXrTA1AC8T4Z2tBSchPQzdac4HIqgu9acSZIzU4I9RUGI
PfQIYJf1M4XMy2X/PzOE8Q/thrTf8RuaJ5ckWGMSIypc2kMU0+Ak8+3IZuEFc3Jq
TFe2X40puj6JY6c8mRL6OZzq6/vaA1+PuxYeEes5lxGZHiQQjuM7qKMusvNPUcYn
2FkjIkdFV2EsnDGqMLwSbuwszbiiBAQmOUA4yeGM+YEFQCq8YKf49HWjL3tWkspV
FMXkuK5UoxHp1GXNWKFszgdrzFTWTq6XxHSyDQlU4B+pjG5p3jszBCZn8WavZGp0
Wzvx18rUiqiIhv9nRr9VONmYJgJyjWaBUdTZzo0vOOIJqG/l0WsAls3O7hMCAwEA
AaOCAb0wggG5MB8GA1UdIwQYMBaAFB8EpH5M9jKxCeKRfOFs31K/zy79MB0GA1Ud
DgQWBBQ5F7NxhjRzIDNlHKpTEEF3XbfNoTAOBgNVHQ8BAf8EBAMCBaAwDAYDVR0T
AQH/BAIwADAdBgNVHSUEFjAUBggrBgEFBQcDBAYIKwYBBQUHAwIwUAYDVR0gBEkw
RzA6BgwrBgEEAbIxAQIBCgEwKjAoBggrBgEFBQcCARYcaHR0cHM6Ly9zZWN0aWdv
LmNvbS9TTUlNRUNQUzAJBgdngQwBBQECME0GA1UdHwRGMEQwQqBAoD6GPGh0dHA6
Ly9jcmwuc2VjdGlnby5jb20vU2VjdGlnb1B1YmxpY0VtYWlsUHJvdGVjdGlvbkNB
UjM2LmNybDB9BggrBgEFBQcBAQRxMG8wSAYIKwYBBQUHMAKGPGh0dHA6Ly9jcnQu
c2VjdGlnby5jb20vU2VjdGlnb1B1YmxpY0VtYWlsUHJvdGVjdGlvbkNBUjM2LmNy
dDAjBggrBgEFBQcwAYYXaHR0cDovL29jc3Auc2VjdGlnby5jb20wGgYDVR0RBBMw
EYEPZGdraW1AZGdraW0ubmV0MA0GCSqGSIb3DQEBCwUAA4IBgQBCdetTKwB72uEu
p0t57uFqk+IfbbCyfd1HTSjZFW8aXavF8RD17TmwCAPcmnWOrGO47GTun6hN5g3T
Q/I9wHnNMzHVtu/IIPD5jKTpDHSWUMCQyEzyAR8ATDAT6jnlHUMcB78pd+dGZPkI
XKmNvocGOUTGKShBbUTZhXqr0EBUz6BOzpG6nVBluTFZqOmd6oMNVoFPMCyRoiW0
FJpsjiyVNls/npGuoGU2HfTYOJeuY00cxd0a81GgQI4IF4cC8rwHTnRZva0UjuhP
heFgp51QC0e5KduGyUMV5BZLB6s+x9oUOFIuNfq1zrTAcJeNGOBfQXTN1I12ZSMf
DNFRzRBE4/ywB2TEuJmkPf6pVdySWZx3dtystNdSKoNg/fGdwEWHfnXWV6is0Rf5
wz4J1UAECqe2d69qVUaabftZx10LN6Jwj2xb2+SB0Cmefjv3EYxO9jnv5oxR+AR4
Q/RAke3KZgmyTwhI1ZrVdHnl+2r56dK74ZR10eugSD5MqmMQzM0=
-----END CERTIFICATE-----
`.trim();

function readCert(pem) {
  try {
    return forge.pki.certificateFromPem(pem.trim());
  } catch {
    throw Error('RSA 인증서 PEM을 확인하세요.');
  }
}

function encrypt(cert, text) {
  const msg = forge.pkcs7.createEnvelopedData();
  msg.addRecipient(cert);
  msg.content = forge.util.createBuffer(text, 'utf8');
  msg.encrypt(undefined, forge.pki.oids['aes256-CBC']);
  return forge.pkcs7.messageToPem(msg).replace(/(BEGIN|END) PKCS7/g, '$1 CMS');
}

function decrypt(cert, pem, keyPem) {
  const key = forge.pki.privateKeyFromPem(keyPem.trim());
  if (!key.n.equals(cert.publicKey.n)) throw Error();
  const msg = forge.pkcs7.messageFromPem(pem.trim().replace(/(BEGIN|END) CMS/g, '$1 PKCS7'));
  const recipient = msg.findRecipient(cert);
  if (!recipient) throw Error();
  msg.decrypt(recipient, key);
  return forge.util.decodeUtf8(msg.content.getBytes());
}

const field = id => document.getElementById(id);
function report(message = '', error = false) {
  field('status').className = error ? 'error' : '';
  field('status').textContent = message;
}
function identify() {
  try {
    const cert = readCert(field('cert').value);
    const email = cert.getExtension('subjectAltName')?.altNames.find(name => name.type === 1)?.value;
    field('subject').textContent = (email || cert.subject.getField('CN')?.value || '이메일 및 CN 없음')
      + ' · RSA ' + cert.publicKey.n.bitLength() + ' bits';
  } catch {
    field('subject').textContent = field('cert').value ? '인증서 형식 확인 필요' : '';
  }
}
field('cert').oninput = identify;
field('sample').onclick = () => {
  field('cert').value = sample;
  identify();
  report();
};
field('sample').click();

for (const input of document.querySelectorAll('input[type=file]')) {
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    input.value = '';
    try {
      field(input.dataset.target).value = await file.text();
      identify();
      report();
    } catch {
      report('파일을 읽을 수 없습니다.', true);
    }
  };
}

field('encrypt').onclick = () => {
  if (!field('plain').value) return report('평문을 입력하세요.', true);
  try {
    field('cipher').value = encrypt(readCert(field('cert').value), field('plain').value);
    report('암호문을 생성했습니다.');
  } catch {
    report('암호화 실패. 수신자 RSA 인증서를 확인하세요.', true);
  }
};
field('decrypt').onclick = () => {
  try {
    field('plain').value = decrypt(readCert(field('cert').value), field('cipher').value, field('key').value);
    report('복호화 결과를 평문에 표시했습니다.');
  } catch {
    report('복호화 실패. 수신자 인증서, 개인키, CMS 암호문과 UTF-8 인코딩을 확인하세요.', true);
  }
};
field('save').onclick = () => {
  if (!field('cipher').value) return report('암호문이 비어 있습니다.', true);
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([field('cipher').value]));
  link.download = 'message.pem';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
field('clear').onclick = () => {
  for (const area of document.querySelectorAll('textarea')) area.value = '';
  identify();
  report();
};
window.addEventListener('pagehide', () => { field('key').value = ''; });
