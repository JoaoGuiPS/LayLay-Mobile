import { PageHeading } from '../components/Brand';
import { colors } from '../theme/tokens';
import React, {
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  View,
  Text,
  StyleSheet,
  Switch,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  ActivityIndicator,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

import {
  SafeAreaView,
} from 'react-native-safe-area-context';

import MaterialCommunityIcons
  from '@expo/vector-icons/MaterialCommunityIcons';

import AsyncStorage
  from '@react-native-async-storage/async-storage';

import {
  DeviceType,
  SmartDevice,
  getDevices,
  refreshDeviceState,
  setDeviceState,
} from '../services/homeService';


const STORAGE_KEY =
  '@laylay_home_devices_v1';


/*
 * Tipos de dispositivos disponíveis.
 */
const DEVICE_TYPES: {
  type: DeviceType;
  title: string;
  icon: any;
}[] = [
  {
    type: 'light',
    title: 'Lâmpada',
    icon: 'lightbulb-outline',
  },

  {
    type: 'fan',
    title: 'Ventilador',
    icon: 'fan',
  },

  {
    type: 'outlet',
    title: 'Tomada',
    icon: 'power-socket-us',
  },

  {
    type: 'tv',
    title: 'TV',
    icon: 'television',
  },

  {
    type: 'air_conditioner',
    title: 'Ar',
    icon: 'air-conditioner',
  },

  {
    type: 'other',
    title: 'Outro',
    icon: 'devices',
  },
];


/*
 * Retorna o ícone correto
 * baseado no tipo do dispositivo.
 */
function iconForDevice(
  type: DeviceType,
) {
  return (
    DEVICE_TYPES.find(
      item => item.type === type,
    )?.icon || 'devices'
  );
}


export default function HomeScreen() {

  /*
   * Dispositivos da casa.
   */
  const [devices, setDevices] =
    useState<SmartDevice[]>([]);


  /*
   * Estados da interface.
   */
  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [
    gatewayOnline,
    setGatewayOnline,
  ] = useState(false);


  /*
   * Modal de adicionar aparelho.
   */
  const [
    addModalVisible,
    setAddModalVisible,
  ] = useState(false);


  /*
   * Formulário.
   */
  const [name, setName] =
    useState('');

  const [room, setRoom] =
    useState('');

  const [
    gatewayId,
    setGatewayId,
  ] = useState('');

  const [type, setType] =
    useState<DeviceType>(
      'outlet',
    );


  /*
   * Carrega os dispositivos
   * quando a página abre.
   */
  useEffect(() => {
    loadHome();
  }, []);


  /*
   * Sempre que os dispositivos
   * mudarem, salva localmente.
   */
  useEffect(() => {

    if (!loading) {
      saveDevices(devices);
    }

  }, [devices, loading]);


  /*
   * Salva os dispositivos
   * no armazenamento do celular.
   */
  async function saveDevices(
    value: SmartDevice[],
  ) {
    try {

      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(value),
      );

    } catch (error) {

      console.log(
        'Erro salvando dispositivos:',
        error,
      );

    }
  }


  /*
   * Recupera os dispositivos
   * salvos anteriormente.
   */
  async function loadLocalDevices():
    Promise<SmartDevice[]> {

    try {

      const stored =
        await AsyncStorage.getItem(
          STORAGE_KEY,
        );

      if (!stored) {
        return [];
      }

      const parsed =
        JSON.parse(stored);

      if (!Array.isArray(parsed)) {
        return [];
      }

      return parsed;

    } catch (error) {

      console.log(
        'Erro lendo dispositivos:',
        error,
      );

      return [];
    }
  }


  /*
   * Inicialização da Home.
   *
   * 1. Carrega dispositivos locais.
   * 2. Tenta conectar com a LayLay.
   * 3. Atualiza os dispositivos reais.
   */
  async function loadHome() {

    setLoading(true);


    /*
     * Mostra primeiro os dispositivos
     * que já estavam salvos.
     */
    const local =
      await loadLocalDevices();

    setDevices(local);


    /*
     * Depois tenta conectar
     * com o PC / Gateway.
     */
    try {

      const remote =
        await getDevices();

      setGatewayOnline(true);


      /*
       * Junta os aparelhos salvos
       * no celular com os encontrados
       * pela LayLay.
       */
      setDevices(previous => {

        const map =
          new Map<
            string,
            SmartDevice
          >();


        previous.forEach(
          device => {

            const key =
              device.gatewayId ||
              device.id;

            map.set(
              key,
              device,
            );
          },
        );


        remote.forEach(
          device => {

            const key =
              device.gatewayId ||
              device.id;

            const localDevice =
              map.get(key);


            map.set(
              key,
              {
                ...device,

                name:
                  localDevice?.name ||
                  device.name,

                room:
                  localDevice?.room ||
                  device.room,

                type:
                  localDevice?.type ||
                  device.type,
              },
            );
          },
        );


        return Array.from(
          map.values(),
        );
      });

    } catch (error) {

      console.log(
        'Gateway indisponível:',
        error,
      );

      setGatewayOnline(false);

    } finally {

      setLoading(false);

    }
  }


  /*
   * Liga ou desliga
   * um dispositivo real.
   */
  async function toggleDevice(
    device: SmartDevice,
    enabled: boolean,
  ) {

    /*
     * Mostra loading somente
     * neste aparelho.
     */
    setDevices(current =>
      current.map(item =>
        item.id === device.id
          ? {
              ...item,
              loading: true,
            }
          : item,
      ),
    );


    try {

      /*
       * Envia o comando
       * para a LayLay.
       */
      const confirmedState =
        await setDeviceState(
          device,
          enabled,
        );


      /*
       * O estado salvo é o estado
       * confirmado pelo gateway.
       */
      setDevices(current =>
        current.map(item =>
          item.id === device.id
            ? {
                ...item,

                enabled:
                  confirmedState,

                online: true,

                loading: false,
              }
            : item,
        ),
      );


      setGatewayOnline(true);

    } catch (error) {

      /*
       * Se o dispositivo não respondeu,
       * marca como offline.
       */
      setDevices(current =>
        current.map(item =>
          item.id === device.id
            ? {
                ...item,

                online: false,

                loading: false,
              }
            : item,
        ),
      );


      Alert.alert(
        'LayLay Home',

        error instanceof Error
          ? error.message
          : 'Não foi possível controlar o dispositivo.',
      );
    }
  }


  /*
   * Atualiza os estados
   * de todos os dispositivos.
   */
  async function refreshAll() {

    if (refreshing) {
      return;
    }


    setRefreshing(true);


    try {

      const updated =
        await Promise.all(

          devices.map(
            async device => {

              try {

                const state =
                  await refreshDeviceState(
                    device,
                  );


                return {
                  ...device,
                  ...state,
                };

              } catch {

                return {
                  ...device,
                  online: false,
                };

              }
            },
          ),
        );


      setDevices(updated);


      /*
       * Se pelo menos um aparelho
       * respondeu, consideramos
       * o gateway conectado.
       */
      setGatewayOnline(
        updated.some(
          device =>
            device.online,
        ),
      );

    } finally {

      setRefreshing(false);

    }
  }


  /*
   * Adiciona dispositivo
   * manualmente.
   */
  function addDevice() {

    const cleanName =
      name.trim();

    const cleanRoom =
      room.trim();

    const cleanGatewayId =
      gatewayId.trim();


    if (!cleanName) {

      Alert.alert(
        'Nome necessário',
        'Digite um nome para o dispositivo.',
      );

      return;
    }


    if (!cleanRoom) {

      Alert.alert(
        'Cômodo necessário',
        'Informe onde o dispositivo está.',
      );

      return;
    }


    /*
     * ID interno do aplicativo.
     */
    const id =
      `${Date.now()}-${Math.random()
        .toString(36)
        .slice(2)}`;


    const newDevice:
      SmartDevice = {

      id,

      gatewayId:
        cleanGatewayId ||
        undefined,

      name: cleanName,

      room: cleanRoom,

      type,

      enabled: false,

      online: false,
    };


    setDevices(current => [
      ...current,
      newDevice,
    ]);


    closeAddModal();
  }


  /*
   * Fecha e limpa o formulário.
   */
  function closeAddModal() {

    setName('');

    setRoom('');

    setGatewayId('');

    setType('outlet');

    setAddModalVisible(false);
  }


  /*
   * Remove dispositivo.
   */
  function removeDevice(
    device: SmartDevice,
  ) {

    Alert.alert(
      'Remover dispositivo',

      `Deseja remover "${device.name}" da LayLay Home?`,

      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },

        {
          text: 'Remover',
          style: 'destructive',

          onPress: () => {

            setDevices(current =>
              current.filter(
                item =>
                  item.id !==
                  device.id,
              ),
            );

          },
        },
      ],
    );
  }


  /*
   * Organiza automaticamente
   * os dispositivos por cômodo.
   */
  const rooms =
    useMemo(() => {

      const result:
        Record<
          string,
          SmartDevice[]
        > = {};


      devices.forEach(
        device => {

          const roomName =
            device.room.trim() ||
            'Outros';


          if (!result[roomName]) {

            result[roomName] = [];

          }


          result[
            roomName
          ].push(device);
        },
      );


      return result;

    }, [devices]);


  return (

    <SafeAreaView
      style={styles.container}
      edges={[
        'top',
        'left',
        'right',
      ]}
    >

      <ScrollView
        contentContainerStyle={
          styles.content
        }
        showsVerticalScrollIndicator={
          false
        }
      >

        {/* ===================== */}
        {/* CABEÇALHO             */}
        {/* ===================== */}

        <PageHeading title="Minha casa" subtitle="Dispositivos e automação residencial." action={
          <TouchableOpacity style={styles.addTopButton} onPress={() => setAddModalVisible(true)} accessibilityLabel="Adicionar dispositivo" accessibilityRole="button">
            <MaterialCommunityIcons name="plus" size={27} color={colors.accentInk}/>
          </TouchableOpacity>
        }/>

        {/* ===================== */}
        {/* GATEWAY               */}
        {/* ===================== */}

        <View
          style={
            styles.gatewayCard
          }
        >

          <View>

            <Text
              style={
                styles.gatewayTitle
              }
            >
              LayLay Home
            </Text>


            <View
              style={
                styles.gatewayStatusRow
              }
            >

              <View
                style={[
                  styles.statusDot,

                  gatewayOnline
                    ? styles.onlineDot
                    : styles.offlineDot,
                ]}
              />


              <Text
                style={[
                  styles.gatewayStatus,

                  gatewayOnline
                    ? styles.onlineText
                    : styles.offlineText,
                ]}
              >
                {gatewayOnline
                  ? 'Gateway conectado'
                  : 'Gateway desconectado'}
              </Text>

            </View>

          </View>


          <TouchableOpacity
            style={
              styles.refreshButton
            }
            onPress={refreshAll}
            disabled={refreshing}
          >

            {refreshing ? (

              <ActivityIndicator
                size="small"
                color={colors.accent}
              />

            ) : (

              <MaterialCommunityIcons
                name="refresh"
                size={25}
                color={colors.accent}
              />

            )}

          </TouchableOpacity>

        </View>


        {/* ===================== */}
        {/* RESUMO               */}
        {/* ===================== */}

        <View style={styles.summaryRow}>

          <SummaryCard
            icon="devices"
            value={`${devices.length}`}
            label="Dispositivos"
          />


          <SummaryCard
            icon="power"
            value={`${
              devices.filter(
                item =>
                  item.enabled,
              ).length
            }`}
            label="Ligados"
          />


          <SummaryCard
            icon="wifi"
            value={`${
              devices.filter(
                item =>
                  item.online,
              ).length
            }`}
            label="Online"
          />

        </View>


        {/* ===================== */}
        {/* CARREGANDO           */}
        {/* ===================== */}

        {loading && (

          <View
            style={
              styles.loadingContainer
            }
          >

            <ActivityIndicator
              color={colors.accent}
              size="large"
            />

            <Text
              style={
                styles.loadingText
              }
            >
              Carregando dispositivos...
            </Text>

          </View>

        )}


        {/* ===================== */}
        {/* CASA VAZIA           */}
        {/* ===================== */}

        {!loading &&
          devices.length === 0 && (

          <View
            style={
              styles.emptyContainer
            }
          >

            <View
              style={
                styles.emptyIcon
              }
            >

              <MaterialCommunityIcons
                name="home-plus-outline"
                size={42}
                color={colors.accent}
              />

            </View>


            <Text
              style={
                styles.emptyTitle
              }
            >
              Sua casa está vazia
            </Text>


            <Text
              style={
                styles.emptyText
              }
            >
              Adicione um dispositivo
              inteligente para começar.
            </Text>


            <TouchableOpacity
              style={
                styles.emptyButton
              }
              onPress={() =>
                setAddModalVisible(
                  true,
                )
              }
            >

              <MaterialCommunityIcons
                name="plus"
                size={21}
                color={colors.accentInk}
              />


              <Text
                style={
                  styles.emptyButtonText
                }
              >
                Adicionar dispositivo
              </Text>

            </TouchableOpacity>

          </View>

        )}


        {/* ===================== */}
        {/* CÔMODOS              */}
        {/* ===================== */}

        {!loading &&
          Object.entries(
            rooms,
          ).map(
            ([
              roomName,
              roomDevices,
            ]) => (

              <View key={roomName}>

                <View
                  style={
                    styles.roomHeader
                  }
                >

                  <Text
                    style={
                      styles.sectionTitle
                    }
                  >
                    {roomName}
                  </Text>


                  <Text
                    style={
                      styles.roomCount
                    }
                  >
                    {
                      roomDevices.length
                    }
                  </Text>

                </View>


                {roomDevices.map(
                  device => (

                    <DeviceCard
                      key={
                        device.id
                      }
                      device={
                        device
                      }
                      onToggle={
                        toggleDevice
                      }
                      onRemove={
                        removeDevice
                      }
                    />

                  ),
                )}

              </View>

            ),
          )}

      </ScrollView>


      {/* ===================== */}
      {/* MODAL NOVO APARELHO   */}
      {/* ===================== */}

      <Modal
        visible={addModalVisible}
        animationType="slide"
        transparent
        onRequestClose={
          closeAddModal
        }
      >

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >

        <Pressable
          style={
            styles.modalOverlay
          }
          onPress={
            closeAddModal
          }
        >

          <Pressable
            style={
              styles.modalContainer
            }
            onPress={() => {}}
          >

            <View
              style={
                styles.modalHandle
              }
            />


            <View
              style={
                styles.modalHeader
              }
            >

              <View>

                <Text
                  style={
                    styles.modalTitle
                  }
                >
                  Novo dispositivo
                </Text>

                <Text
                  style={
                    styles.modalSubtitle
                  }
                >
                  Adicione à LayLay Home
                </Text>

              </View>


              <TouchableOpacity
                style={
                  styles.closeButton
                }
                onPress={
                  closeAddModal
                }
              >

                <MaterialCommunityIcons
                  name="close"
                  size={23}
                  color={colors.text}
                />

              </TouchableOpacity>

            </View>


            {/* NOME */}

            <Text
              style={
                styles.inputLabel
              }
            >
              Nome
            </Text>

            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Ex: Ventilador"
              placeholderTextColor={colors.dim}
            />


            {/* CÔMODO */}

            <Text
              style={
                styles.inputLabel
              }
            >
              Cômodo
            </Text>

            <TextInput
              style={styles.input}
              value={room}
              onChangeText={setRoom}
              placeholder="Ex: Quarto"
              placeholderTextColor={colors.dim}
            />


            {/* TIPO */}

            <Text
              style={
                styles.inputLabel
              }
            >
              Tipo
            </Text>


            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={
                false
              }
              contentContainerStyle={
                styles.typeList
              }
            >

              {DEVICE_TYPES.map(
                item => {

                  const selected =
                    type ===
                    item.type;


                  return (

                    <TouchableOpacity
                      key={
                        item.type
                      }
                      style={[
                        styles.typeButton,

                        selected &&
                          styles.typeButtonActive,
                      ]}
                      onPress={() =>
                        setType(
                          item.type,
                        )
                      }
                    >

                      <MaterialCommunityIcons
                        name={
                          item.icon
                        }
                        size={25}
                        color={
                          selected
                            ? colors.text
                            : colors.dim
                        }
                      />


                      <Text
                        style={[
                          styles.typeText,

                          selected &&
                            styles.typeTextActive,
                        ]}
                      >
                        {
                          item.title
                        }
                      </Text>

                    </TouchableOpacity>

                  );

                },
              )}

            </ScrollView>


            {/* ID GATEWAY */}

            <Text
              style={
                styles.inputLabel
              }
            >
              ID na LayLay
            </Text>


            <TextInput
              style={styles.input}
              value={gatewayId}
              onChangeText={
                setGatewayId
              }
              placeholder="Opcional por enquanto"
              placeholderTextColor={colors.dim}
              autoCapitalize="none"
            />


            <Text
              style={
                styles.gatewayHint
              }
            >
              Esse ID não é a Local Key
              da Tuya. Ele é apenas a
              identificação que a LayLay
              usa para encontrar o
              dispositivo no gateway.
            </Text>


            {/* SALVAR */}

            <TouchableOpacity
              style={
                styles.saveButton
              }
              onPress={addDevice}
            >

              <MaterialCommunityIcons
                name="plus"
                size={22}
                color={colors.accentInk}
              />


              <Text
                style={
                  styles.saveButtonText
                }
              >
                Adicionar dispositivo
              </Text>

            </TouchableOpacity>

          </Pressable>

        </Pressable>

        </KeyboardAvoidingView>

      </Modal>

    </SafeAreaView>
  );
}



/*
 * CARD DE DISPOSITIVO
 */
function DeviceCard({
  device,
  onToggle,
  onRemove,
}: {
  device: SmartDevice;

  onToggle: (
    device: SmartDevice,
    enabled: boolean,
  ) => void;

  onRemove: (
    device: SmartDevice,
  ) => void;
}) {

  return (

    <TouchableOpacity
      activeOpacity={0.85}
      onLongPress={() =>
        onRemove(device)
      }
      style={[
        styles.deviceCard,

        device.enabled &&
          styles.deviceCardActive,
      ]}
    >

      <View
        style={[
          styles.deviceIcon,

          device.enabled &&
            styles.deviceIconActive,
        ]}
      >

        <MaterialCommunityIcons
          name={
            iconForDevice(
              device.type,
            )
          }
          size={28}
          color={
            device.enabled
              ? colors.accentInk
              : colors.dim
          }
        />

      </View>


      <View
        style={
          styles.deviceInfo
        }
      >

        <Text
          style={
            styles.deviceName
          }
        >
          {device.name}
        </Text>


        <View
          style={
            styles.deviceStatusRow
          }
        >

          <View
            style={[
              styles.smallDot,

              device.online
                ? styles.onlineDot
                : styles.offlineDot,
            ]}
          />


          <Text
            style={[
              styles.deviceStatus,

              device.online
                ? styles.onlineText
                : styles.offlineText,
            ]}
          >

            {device.online

              ? device.enabled

                ? 'Ligado'

                : 'Desligado'

              : 'Offline'}

          </Text>

        </View>

      </View>


      {device.loading ? (

        <View
          style={
            styles.switchLoading
          }
        >

          <ActivityIndicator
            size="small"
            color={colors.accent}
          />

        </View>

      ) : (

        <Switch
          value={
            device.enabled
          }
          onValueChange={
            enabled =>
              onToggle(
                device,
                enabled,
              )
          }
          trackColor={{
            false: colors.elevated,
            true: colors.accentBorder,
          }}
          thumbColor={
            device.enabled
              ? colors.accent
              : colors.muted
          }
        />

      )}

    </TouchableOpacity>
  );
}



/*
 * CARDS DE RESUMO
 */
function SummaryCard({
  icon,
  value,
  label,
}: {
  icon: any;
  value: string;
  label: string;
}) {

  return (

    <View
      style={
        styles.summaryCard
      }
    >

      <MaterialCommunityIcons
        name={icon}
        size={22}
        color={colors.accent}
      />


      <Text
        style={
          styles.summaryValue
        }
      >
        {value}
      </Text>


      <Text
        style={
          styles.summaryLabel
        }
      >
        {label}
      </Text>

    </View>
  );
}



/*
 * ESTILOS
 */
const styles =
  StyleSheet.create({

    container: {
      flex: 1,
      backgroundColor: colors.background,
    },


    content: {
      paddingHorizontal: 20,
      paddingBottom: 35,
    },


    header: {
      marginTop: 10,

      flexDirection: 'row',

      justifyContent:
        'space-between',

      alignItems: 'center',
    },


    title: {
      color: colors.text,

      fontSize: 28,

      fontWeight: '600',
    },


    subtitle: {
      color: colors.dim,

      marginTop: 5,
    },


    addTopButton: {
      width: 48,
      height: 48,

      borderRadius: 15,

      alignItems: 'center',
      justifyContent: 'center',

      backgroundColor: colors.accent,
    },


    gatewayCard: {
      marginTop: 24,

      padding: 18,

      flexDirection: 'row',

      alignItems: 'center',

      justifyContent:
        'space-between',

      borderRadius: 19,

      backgroundColor: colors.surface,

      borderWidth: 1,

      borderColor: colors.accentBorder,
    },


    gatewayTitle: {
      color: colors.text,

      fontSize: 17,

      fontWeight: '600',
    },


    gatewayStatusRow: {
      flexDirection: 'row',

      alignItems: 'center',

      marginTop: 6,
    },


    statusDot: {
      width: 8,
      height: 8,

      borderRadius: 4,

      marginRight: 7,
    },


    smallDot: {
      width: 6,
      height: 6,

      borderRadius: 3,

      marginRight: 6,
    },


    onlineDot: {
      backgroundColor: colors.green,
    },


    offlineDot: {
      backgroundColor: colors.dim,
    },


    gatewayStatus: {
      fontSize: 12,
    },


    onlineText: {
      color: colors.green,
    },


    offlineText: {
      color: colors.dim,
    },


    refreshButton: {
      width: 44,
      height: 44,

      borderRadius: 14,

      alignItems: 'center',

      justifyContent: 'center',

      backgroundColor: colors.accentSoft,
    },


    summaryRow: {
      flexDirection: 'row',

      gap: 9,

      marginTop: 15,
    },


    summaryCard: {
      flex: 1,

      paddingVertical: 14,

      alignItems: 'center',

      borderRadius: 16,

      backgroundColor: colors.surface,

      borderWidth: 1,

      borderColor: colors.elevated,
    },


    summaryValue: {
      color: colors.text,

      fontSize: 19,

      fontWeight: '600',

      marginTop: 5,
    },


    summaryLabel: {
      color: colors.dim,

      fontSize: 10,

      marginTop: 2,
    },


    roomHeader: {
      marginTop: 26,

      marginBottom: 12,

      flexDirection: 'row',

      alignItems: 'center',
    },


    sectionTitle: {
      color: colors.text,

      fontSize: 18,

      fontWeight: '600',
    },


    roomCount: {
      marginLeft: 8,

      paddingHorizontal: 8,

      paddingVertical: 3,

      borderRadius: 10,

      overflow: 'hidden',

      backgroundColor: colors.accentSoft,

      color: colors.accent,

      fontSize: 11,

      fontWeight: '600',
    },


    deviceCard: {
      padding: 15,

      marginBottom: 10,

      flexDirection: 'row',

      alignItems: 'center',

      borderRadius: 17,

      backgroundColor: colors.surface,

      borderWidth: 1,

      borderColor: colors.border,
    },


    deviceCardActive: {
      borderColor: colors.accentBorder,

      backgroundColor: colors.accentSoft,
    },


    deviceIcon: {
      width: 52,
      height: 52,

      borderRadius: 15,

      alignItems: 'center',

      justifyContent: 'center',

      backgroundColor: colors.elevated,
    },


    deviceIconActive: {
      backgroundColor: colors.accent,
    },


    deviceInfo: {
      flex: 1,

      marginLeft: 14,
    },


    deviceName: {
      color: colors.text,

      fontSize: 15,

      fontWeight: '600',
    },


    deviceStatusRow: {
      flexDirection: 'row',

      alignItems: 'center',

      marginTop: 6,
    },


    deviceStatus: {
      fontSize: 11,
    },


    switchLoading: {
      width: 51,

      alignItems: 'center',
    },


    loadingContainer: {
      alignItems: 'center',

      paddingVertical: 50,
    },


    loadingText: {
      color: colors.dim,

      marginTop: 12,
    },


    emptyContainer: {
      marginTop: 35,

      padding: 28,

      alignItems: 'center',

      borderRadius: 22,

      backgroundColor: colors.surface,

      borderWidth: 1,

      borderColor: colors.border,
    },


    emptyIcon: {
      width: 72,
      height: 72,

      borderRadius: 36,

      alignItems: 'center',

      justifyContent: 'center',

      backgroundColor: colors.accentSoft,
    },


    emptyTitle: {
      color: colors.text,

      fontSize: 17,

      fontWeight: '600',

      marginTop: 17,
    },


    emptyText: {
      color: colors.dim,

      fontSize: 12,

      textAlign: 'center',

      marginTop: 6,
    },


    emptyButton: {
      height: 48,

      paddingHorizontal: 18,

      marginTop: 20,

      borderRadius: 15,

      flexDirection: 'row',

      alignItems: 'center',

      justifyContent: 'center',

      gap: 7,

      backgroundColor: colors.accent,
    },


    emptyButtonText: {
      color: colors.accentInk,

      fontSize: 13,

      fontWeight: '600',
    },


    modalOverlay: {
      flex: 1,

      justifyContent: 'flex-end',

      backgroundColor:
        'rgba(0,0,0,0.65)',
    },


    modalContainer: {
      paddingHorizontal: 20,

      paddingTop: 10,

      paddingBottom: 35,

      borderTopLeftRadius: 28,

      borderTopRightRadius: 28,

      backgroundColor: colors.background,
    },


    modalHandle: {
      width: 42,

      height: 4,

      alignSelf: 'center',

      borderRadius: 2,

      backgroundColor: colors.elevated,

      marginBottom: 17,
    },


    modalHeader: {
      flexDirection: 'row',

      justifyContent:
        'space-between',

      alignItems: 'center',

      marginBottom: 22,
    },


    modalTitle: {
      color: colors.text,

      fontSize: 21,

      fontWeight: '600',
    },


    modalSubtitle: {
      color: colors.dim,

      fontSize: 12,

      marginTop: 3,
    },


    closeButton: {
      width: 42,

      height: 42,

      borderRadius: 14,

      alignItems: 'center',

      justifyContent: 'center',

      backgroundColor: colors.elevated,
    },


    inputLabel: {
      color: colors.muted,

      fontSize: 12,

      fontWeight: '600',

      marginBottom: 7,

      marginTop: 12,
    },


    input: {
      height: 50,

      paddingHorizontal: 15,

      borderRadius: 15,

      color: colors.text,

      backgroundColor: colors.elevated,

      borderWidth: 1,

      borderColor: colors.border,
    },


    typeList: {
      gap: 9,

      paddingVertical: 2,
    },


    typeButton: {
      minWidth: 92,

      padding: 12,

      alignItems: 'center',

      borderRadius: 15,

      backgroundColor: colors.elevated,

      borderWidth: 1,

      borderColor: colors.border,
    },


    typeButtonActive: {
      backgroundColor: colors.accentSoft,

      borderColor: colors.accentBorder,
    },


    typeText: {
      color: colors.dim,

      fontSize: 10,

      fontWeight: '600',

      marginTop: 7,
    },


    typeTextActive: {
      color: colors.text,
    },


    gatewayHint: {
      color: colors.dim,

      fontSize: 10,

      lineHeight: 14,

      marginTop: 7,
    },


    saveButton: {
      height: 52,

      marginTop: 24,

      borderRadius: 16,

      flexDirection: 'row',

      alignItems: 'center',

      justifyContent: 'center',

      gap: 8,

      backgroundColor: colors.accent,
    },


    saveButtonText: {
      color: colors.accentInk,

      fontSize: 14,

      fontWeight: '600',
    },
  });