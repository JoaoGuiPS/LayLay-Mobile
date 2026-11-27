export type DeviceType =
  | 'light'
  | 'fan'
  | 'outlet'
  | 'tv'
  | 'air_conditioner'
  | 'other';

export type SmartDevice = {
  id: string;
  gatewayId?: string;

  name: string;
  room: string;
  type: DeviceType;

  enabled: boolean;
  online: boolean;

  loading?: boolean;
};

/*
 * IMPORTANTE
 *
 * No celular físico, "localhost" apontaria para o próprio celular,
 * e não para o computador.
 *
 * Quando criarmos a API Python, coloque aqui o IP do PC.
 *
 * Exemplo:
 *
 * http://192.168.0.15:8765
 */
const LAYLAY_HOME_API =
  'http://192.168.0.15:8765';

const REQUEST_TIMEOUT_MS = 5000;

async function fetchWithTimeout(
  url: string,
  options?: RequestInit,
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    REQUEST_TIMEOUT_MS,
  );
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
}

type ApiDevice = {
  id: string;
  name: string;
  room?: string;
  type?: DeviceType;
  enabled?: boolean;
  online?: boolean;
};

/*
 * Lista os dispositivos conhecidos pela LayLay.
 */
export async function getDevices(): Promise<SmartDevice[]> {
  const response = await fetchWithTimeout(
    `${LAYLAY_HOME_API}/iot/devices`,
  );

  if (!response.ok) {
    throw new Error(
      'Não foi possível carregar os dispositivos.',
    );
  }

  const data: ApiDevice[] =
    await response.json();

  return data.map(device => ({
    id: device.id,
    gatewayId: device.id,

    name: device.name,
    room: device.room || 'Sem cômodo',
    type: device.type || 'other',

    enabled: Boolean(device.enabled),
    online:
      device.online === undefined
        ? true
        : Boolean(device.online),
  }));
}

/*
 * Envia ligar/desligar para a LayLay.
 */
export async function setDeviceState(
  device: SmartDevice,
  enabled: boolean,
): Promise<boolean> {
  const response = await fetchWithTimeout(
    `${LAYLAY_HOME_API}/iot/devices/${device.gatewayId || device.id}/state`,
    {
      method: 'POST',

      headers: {
        'Content-Type': 'application/json',
      },

      body: JSON.stringify({
        enabled,
      }),
    },
  );

  if (!response.ok) {
    throw new Error(
      `Não foi possível ${
        enabled ? 'ligar' : 'desligar'
      } ${device.name}.`,
    );
  }

  const data = await response.json();

  return Boolean(data.enabled);
}

/*
 * Consulta o estado real.
 */
export async function refreshDeviceState(
  device: SmartDevice,
): Promise<{
  enabled: boolean;
  online: boolean;
}> {
  const response = await fetchWithTimeout(
    `${LAYLAY_HOME_API}/iot/devices/${device.gatewayId || device.id}/state`,
  );

  if (!response.ok) {
    return {
      enabled: device.enabled,
      online: false,
    };
  }

  const data = await response.json();

  return {
    enabled: Boolean(data.enabled),
    online: true,
  };
}