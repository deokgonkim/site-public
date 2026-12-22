'use strict';

const sample = `
-----BEGIN CERTIFICATE-----
MIIEJDCCAoygAwIBAgIUAaUFG9zDR/2ffomAUrE6rU4zZCMwDQYJKoZIhvcNAQEL
BQAwEDEOMAwGA1UEAwwFZGdraW0wHhcNMjYxMjIxMjMzMDA2WhcNMjcxMjIxMjMz
MDA2WjAQMQ4wDAYDVQQDDAVkZ2tpbTCCAaIwDQYJKoZIhvcNAQEBBQADggGPADCC
AYoCggGBALUgjezmnF8u6hkZuB3IrQoTzRDAwsTSX8OCw1B8qk5s16NH4plL/9Hy
1TQdFTxXmF7m28WgkXDf4JBAuh6IiaLyz8LgfUM28fXxB1icAcO9FoS9cBt+4c67
7CUyItkuTDaG2OYTxF1xOXuIiJHi1/YWSNZsbBUQ1zWSbjiz3WZDfL+quI5lSYpU
TrtaUY8caDZhTg3l58+PF4iNHiskoWaLIga+SPjMzVdpwpZgmq5QspbCN1PEVyJg
3ynoYp/ZHnCgQBSU3XP1j6/FuK3X4V47c8iSX6FaJzG3o0p8+wsMJvrVdSjyhMmp
Q+JIZbF1xKIyZIlZ6GyB1nrSw3e0vUHcEY4+RCszaTWxiLjUlNaZhxnOAuWEmsLU
jPsF5j2aKB+AeqNwMyyqdt4AYbbIwPaNEMiKXLeL2fXvYnK1pMnToUL9ncqbsO99
5TvqUsxvh6rrswydIyA1wrkF02v9nhWQagk6hNjNNYjiT5sC7zswemxJxmvxx4Ib
B3kLmiqp0QIDAQABo3YwdDAdBgNVHQ4EFgQUF6EaXqWr3ZaM/cJq6Wy/0T7SiW0w
HwYDVR0jBBgwFoAUF6EaXqWr3ZaM/cJq6Wy/0T7SiW0wDAYDVR0TAQH/BAIwADAO
BgNVHQ8BAf8EBAMCBDAwFAYDVR0lBA0wCwYJKwYBBAGCN1ABMA0GCSqGSIb3DQEB
CwUAA4IBgQBSY84dlIvg3LWxTs3CdGJyT18U7kI2AJRQknO1eCWuXrdG9uDHzwz+
VSxGMAxn/jBORwEHHpyOXQFn/vwQYnqUHKofZ9NZmHefu+C+7bSqfAyDLOj2TY/V
4e5ipUnGZu4H6H+LasUk3Vycx+eGtXw/Ib8y+mFZAbuuoER4XsNQIS6Df4LaBkan
dofKzys9yWp6ilG6Fmv7WJ/F/GT7m8yl8xTMRj1lHccPoxFBpYIRjNODyS/z9TgP
zxXuEMQsootdJO2dwnGPU5RvekH0SrUqmYF0sfzfRR0Se9FvAuOYu4vQ5G+FK31k
7FzpxRHcqfoo6CLepJ3dKVZvszJ3JTNgGmZI0zLo3R0NsxVvlomAk8FDfHHWOAoS
kB2EjAb4z8aMhDYl86ATx/O8F/8cRCWci0o1V7KBtoB9ywzBJKnb/MO1hbUhrXdE
HjUGo+SfOya6FhIcJoThabhMO2AZ5mvw0sLpbbFtVEGuu3gHXT+vVt3wEY2Y5bxB
A7oEUFsIlZI=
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
    field('subject').textContent = (cert.subject.getField('CN')?.value || 'CN 없음')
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
