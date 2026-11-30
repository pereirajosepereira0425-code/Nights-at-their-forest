import type { BodyPartId, BuiltStructure, MedicalToolId, RemotePlayerState } from './types';

export interface MultiplayerCallbacks {
  onWelcome: (roomCode: string, peers: RemotePlayerState[], structures: BuiltStructure[]) => void;
  onPeerState: (peer: RemotePlayerState) => void;
  onPeerLeave: (playerId: string) => void;
  onStructure: (structure: BuiltStructure) => void;
  onMedicalAction: (toolId: MedicalToolId, fromId: string, fromName: string, partId?: BodyPartId) => void;
  onConnectionChange: (connected: boolean) => void;
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private callbacks: MultiplayerCallbacks;
  private currentRoom = 'FOREST-1';
  private localId: string;
  private disposed = false;

  constructor(localId: string, callbacks: MultiplayerCallbacks) {
    this.localId = localId;
    this.callbacks = callbacks;
  }

  public connect(roomCode: string, initialState: RemotePlayerState): void {
    this.currentRoom = roomCode.trim().toUpperCase() || 'FOREST-1';
    this.disconnect();

    try {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws`;
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.addEventListener('open', () => {
        if (this.disposed || this.ws !== ws) return;
        this.callbacks.onConnectionChange(true);
        ws.send(
          JSON.stringify({
            type: 'mp:join',
            roomCode: this.currentRoom,
            playerId: this.localId,
            state: initialState,
          }),
        );
      });

      ws.addEventListener('message', (ev) => {
        if (this.disposed || this.ws !== ws) return;
        try {
          const msg = JSON.parse(String(ev.data)) as {
            type: string;
            roomCode?: string;
            peers?: RemotePlayerState[];
            structures?: BuiltStructure[];
            state?: RemotePlayerState;
            playerId?: string;
            structure?: BuiltStructure;
            toolId?: MedicalToolId;
            fromId?: string;
            fromName?: string;
            partId?: BodyPartId;
          };

          if (msg.type === 'mp:welcome') {
            this.callbacks.onWelcome(
              msg.roomCode || this.currentRoom,
              msg.peers || [],
              msg.structures || [],
            );
          } else if (msg.type === 'mp:peer_state' && msg.state) {
            this.callbacks.onPeerState(msg.state);
          } else if (msg.type === 'mp:peer_leave' && msg.playerId) {
            this.callbacks.onPeerLeave(msg.playerId);
          } else if (msg.type === 'mp:structure' && msg.structure) {
            this.callbacks.onStructure(msg.structure);
          } else if (msg.type === 'mp:medical_action' && msg.toolId && msg.fromId) {
            this.callbacks.onMedicalAction(
              msg.toolId,
              msg.fromId,
              msg.fromName || 'Teammate',
              msg.partId,
            );
          }
        } catch {
          // Ignore invalid packet
        }
      });

      ws.addEventListener('close', () => {
        if (this.ws === ws) {
          this.ws = null;
          this.callbacks.onConnectionChange(false);
        }
      });

      ws.addEventListener('error', () => {
        if (this.ws === ws) {
          this.callbacks.onConnectionChange(false);
        }
      });
    } catch {
      this.callbacks.onConnectionChange(false);
    }
  }

  public sendPlayerState(state: RemotePlayerState): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'mp:state', state }));
    }
  }

  public sendStructure(structure: BuiltStructure): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'mp:structure', structure }));
    }
  }

  public sendMedicalAction(
    toolId: MedicalToolId,
    targetId: string,
    fromName: string,
    partId?: BodyPartId,
  ): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          type: 'mp:medical_action',
          toolId,
          targetId,
          partId,
          fromName,
        }),
      );
    }
  }

  public disconnect(): void {
    const ws = this.ws;
    this.ws = null;
    if (ws) {
      try {
        if (ws.readyState === WebSocket.CONNECTING) {
          ws.addEventListener('open', () => {
            try {
              ws.close();
            } catch {
              // Ignore close errors
            }
          }, { once: true });
        } else if (ws.readyState === WebSocket.OPEN) {
          ws.close();
        }
      } catch {
        // Ignore close errors
      }
    }
    this.callbacks.onConnectionChange(false);
  }

  public dispose(): void {
    this.disposed = true;
    this.disconnect();
  }
}
