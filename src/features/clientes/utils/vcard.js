const utf8Decoder =
  typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8') : null;

function decodeQuotedPrintable(value) {
  const text = value.replace(/=\r?\n/g, '');
  const bytes = [];

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    const hex = text.slice(index + 1, index + 3);

    if (character === '=' && /^[0-9A-Fa-f]{2}$/.test(hex)) {
      bytes.push(parseInt(hex, 16));
      index += 2;
    } else {
      bytes.push(character.charCodeAt(0));
    }
  }

  try {
    return utf8Decoder
      ? utf8Decoder.decode(new Uint8Array(bytes))
      : text;
  } catch {
    return text;
  }
}

function unescapeText(value = '') {
  return value
    .replace(/\\n/gi, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
    .trim();
}

function decodeValue(value, quotedPrintable = false) {
  const decoded = quotedPrintable ? decodeQuotedPrintable(value) : value;
  return unescapeText(decoded);
}

/** Divide un valor estructurado de vCard (N, ADR) respetando los `\;`. */
function splitStructured(value = '') {
  const parts = [];
  let current = '';
  let escaped = false;

  for (const character of value) {
    if (escaped) {
      current += character;
      escaped = false;
      continue;
    }

    if (character === '\\') {
      escaped = true;
      continue;
    }

    if (character === ';') {
      parts.push(current);
      current = '';
      continue;
    }

    current += character;
  }

  parts.push(current);
  return parts;
}

function pushUnique(list, value) {
  const clean = String(value ?? '').trim();
  if (!clean) return;
  if (!list.includes(clean)) list.push(clean);
}

/**
 * Lee un archivo vCard (.vcf) exportado desde Android y devuelve los contactos
 * con los datos disponibles. No guarda nada: solo transforma el texto.
 */
export function parseVcf(text) {
  if (!text || !/BEGIN:VCARD/i.test(text)) return [];

  const source = String(text).replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '');
  const cards = source.split(/BEGIN:VCARD/i).slice(1);
  const contacts = [];

  for (const card of cards) {
    const body = card.split(/END:VCARD/i)[0];
    const record = {
      name: '',
      organization: '',
      phones: [],
      emails: [],
      addresses: [],
      notes: '',
      birthday: '',
    };
    const nameParts = [];

    for (const rawLine of body.split('\n')) {
      const line = rawLine.trim();
      if (!line) continue;

      const separator = line.indexOf(':');
      if (separator <= 0) continue;

      const header = line.slice(0, separator);
      const rawValue = line.slice(separator + 1);
      const [property, ...params] = header.split(';');
      const key = property.trim().toUpperCase();
      const quotedPrintable = params.some((param) =>
        /QUOTED-PRINTABLE/i.test(param),
      );

      switch (key) {
        case 'FN': {
          const value = decodeValue(rawValue, quotedPrintable);
          if (value) record.name = value;
          break;
        }
        case 'N': {
          const parts = splitStructured(rawValue).map((part) =>
            decodeValue(part, quotedPrintable),
          );
          nameParts.push(...parts);
          break;
        }
        case 'ORG': {
          if (!record.organization) {
            record.organization = decodeValue(rawValue, quotedPrintable)
              .split(';')
              .filter(Boolean)
              .join(' ');
          }
          break;
        }
        case 'TEL': {
          const phone = decodeValue(rawValue, quotedPrintable).replace(
            /^tel:/i,
            '',
          );
          pushUnique(record.phones, phone);
          break;
        }
        case 'EMAIL': {
          const email = decodeValue(rawValue, quotedPrintable).replace(
            /^mailto:/i,
            '',
          );
          pushUnique(record.emails, email);
          break;
        }
        case 'ADR': {
          const parts = splitStructured(rawValue)
            .map((part) => decodeValue(part, quotedPrintable))
            .filter(Boolean);
          pushUnique(record.addresses, parts.join(', '));
          break;
        }
        case 'NOTE': {
          if (!record.notes) {
            record.notes = decodeValue(rawValue, quotedPrintable);
          }
          break;
        }
        case 'BDAY': {
          const value = decodeValue(rawValue, quotedPrintable);
          if (value) record.birthday = value;
          break;
        }
        default:
          break;
      }
    }

    if (!record.name && nameParts.length > 0) {
      const [lastName, firstName, additional, prefix] = nameParts;
      record.name = [prefix, firstName, additional, lastName]
        .filter(Boolean)
        .join(' ')
        .trim();
    }

    const phone = record.phones[0] ?? '';
    const email = record.emails[0] ?? '';
    const name = record.name || phone || email;

    if (!name && record.phones.length === 0 && record.emails.length === 0) {
      continue;
    }

    contacts.push({
      name,
      phone,
      phones: record.phones,
      email,
      emails: record.emails,
      address: record.addresses[0] ?? '',
      addresses: record.addresses,
      notes: record.notes,
      organization: record.organization,
      birthday: record.birthday,
      origin: 'android',
    });
  }

  return contacts;
}

/** Clave usada para no duplicar contactos ya importados. */
export function clientKey(client) {
  const digits = String(client?.phone ?? '').replace(/\D/g, '');
  if (digits) return `phone:${digits}`;

  const email = String(client?.email ?? '').trim().toLowerCase();
  if (email) return `email:${email}`;

  return `name:${String(client?.name ?? '').trim().toLowerCase()}`;
}
