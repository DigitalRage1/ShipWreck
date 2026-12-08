(function () {
  const allowedVehicles = ['boat', 'car', 'tank', 'plane', 'foot'];
  const stunServers = [
    { urls: 'stun:stun.cloudflare.com:3478' },
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.services.mozilla.com:3478' },
  ];

  function cleanAppearance(value) {
    const result = {
      body: 'masculine',
      hair: 'short',
      accessory: 'none',
      skin: '#f1c27d',
      coat: '#1e3a5f',
      hairColor: '#38251a',
    };
    if (!value || typeof value !== 'object') return result;
    if (['masculine', 'feminine'].includes(value.body)) result.body = value.body;
    if (['short', 'long', 'curly', 'bald'].includes(value.hair)) result.hair = value.hair;
    if (['none', 'cap', 'glasses', 'scarf'].includes(value.accessory)) result.accessory = value.accessory;
    ['skin', 'coat', 'hairColor'].forEach((key) => {
      if (typeof value[key] === 'string' && /^#[0-9a-f]{6}$/i.test(value[key])) result[key] = value[key];
    });
    return result;
  }

  function isAllowedGameAction(action, relay) {
    return ['swing', 'salute'].includes(action) || (action === 'relay' && ['tide', 'gale', 'ember'].includes(relay));
  }

  function makeId() {
    return Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
  }

  function cleanState(value) {
    const result = {};
    if (!value || typeof value !== 'object') return result;
    ['x', 'y', 'z', 'heading', 'pitch', 'roll', 'speed', 'waterline', 'health'].forEach((key) => {
      const number = value[key];
      if (typeof number === 'number' && Number.isFinite(number)) result[key] = Math.max(-1000000, Math.min(1000000, number));
    });
    if (allowedVehicles.includes(value.vehicle)) result.vehicle = value.vehicle;
    result.appearance = cleanAppearance(value.appearance);
    return result;
  }

  const bridge = {
    ready: true,
    active: false,
    connecting: false,
    isHost: false,
    userId: null,
    roomId: null,
    name: 'Captain',
    color: '#38bdf8',
    password: '',
    peers: new Map(),
    chatMessages: [],
    hostConnections: new Map(),
    guestConnection: null,
    latestState: { x: 0, y: 0, z: 0, heading: 0, vehicle: 'boat' },
    peerUpdateTimer: null,
    errorReason: null,

    _emit(name, detail) {
      window.dispatchEvent(new CustomEvent(name, { detail }));
    },

    _status(reason) {
      this._emit('mp-status', {
        ready: this.ready,
        active: this.active,
        connecting: this.connecting,
        isHost: this.isHost,
        userId: this.userId,
        reason: reason || (this.active ? 'Connected to peers' : 'Ready for peer connection'),
      });
    },

    _schedulePeerUpdate() {
      if (this.peerUpdateTimer !== null) return;
      this.peerUpdateTimer = window.setTimeout(() => {
        this.peerUpdateTimer = null;
        this._emit('mp-peers-updated');
      }, 250);
    },

    _newConnection(settings) {
      if (typeof RTCPeerConnection !== 'function') {
        throw new Error('This browser does not support WebRTC peer connections.');
      }
      const options = settings || {};
      const turnUrl = typeof options.turnUrl === 'string' ? options.turnUrl.trim() : '';
      const turnUsername = typeof options.turnUsername === 'string' ? options.turnUsername.trim() : '';
      const turnCredential = typeof options.turnCredential === 'string' ? options.turnCredential : '';
      const iceServers = stunServers.slice();
      if (turnUrl) {
        if (!/^turns?:/i.test(turnUrl)) {
          throw new Error('TURN server addresses must start with turn: or turns:.');
        }
        if (!turnUsername || !turnCredential) {
          throw new Error('Enter both the TURN username and credential, or leave all TURN fields blank.');
        }
        iceServers.push({ urls: turnUrl, username: turnUsername, credential: turnCredential });
      } else if (turnUsername || turnCredential) {
        throw new Error('Enter a TURN server address, username, and credential together.');
      }
      return new RTCPeerConnection({ iceServers, iceCandidatePoolSize: 2 });
    },

    async _waitForIceGathering(pc) {
      if (pc.iceGatheringState === 'complete') return true;
      return new Promise((resolve, reject) => {
        let finished = false;
        let settleTimer = null;
        const finish = (complete, error) => {
          if (finished) return;
          finished = true;
          window.clearTimeout(timeout);
          window.clearTimeout(settleTimer);
          pc.removeEventListener('icecandidate', onCandidate);
          pc.removeEventListener('icegatheringstatechange', onChange);
          if (error) reject(error);
          else resolve(complete);
        };
        const observe = () => {
          if (pc.iceGatheringState === 'complete') {
            finish(true);
            return;
          }
          window.clearTimeout(settleTimer);
          if (pc.localDescription && pc.localDescription.sdp.includes('a=candidate:')) {
            settleTimer = window.setTimeout(() => finish(false), 2500);
          }
        };
        const onCandidate = () => observe();
        const onChange = () => observe();
        const timeout = window.setTimeout(() => {
          if (pc.localDescription && pc.localDescription.sdp.includes('a=candidate:')) {
            finish(false);
          } else {
            finish(false, new Error('ICE gathering timed out without any candidates. Check STUN access or configure a TURN relay.'));
          }
        }, 15000);
        pc.addEventListener('icecandidate', onCandidate);
        pc.addEventListener('icegatheringstatechange', onChange);
        observe();
      });
    },

    async createInvite(settings) {
      const options = settings || {};
      if (this.active && !this.isHost) throw new Error('Disconnect from the current room before hosting one.');
      if (this.isHost && this.hostConnections.size >= 15) throw new Error('This room is full (16 players maximum).');
      const pc = this._newConnection(options);
      if (!this.isHost) {
        this.isHost = true;
        this.active = true;
        this.connecting = false;
        this.userId = makeId();
        this.roomId = makeId();
        this.name = options.name || 'Captain';
        this.color = options.color || '#38bdf8';
        this.password = options.password || '';
        this.latestState = { x: 0, y: 0, z: 0, heading: 0, vehicle: 'boat', appearance: cleanAppearance(options.appearance) };
        this._emit('mp-peers-updated');
        this._status('Hosting room. Create an invite for each guest.');
      }

      const peerId = makeId();
      const context = { id: peerId, pc, channel: null, authenticated: false, state: {} };
      this.hostConnections.set(peerId, context);
      this._watchHostConnection(context);
      const channel = pc.createDataChannel('saltwake', { ordered: true });
      this._attachHostChannel(context, channel);
      let iceGatheringComplete = true;

      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        this._status('Gathering network routes for the invite…');
        iceGatheringComplete = await this._waitForIceGathering(pc);
        if (!pc.localDescription.sdp.includes('a=candidate:')) {
          throw new Error('No ICE candidates were gathered. Check that STUN traffic is allowed on this network.');
        }
      } catch (error) {
        this._removeHostConnection(context);
        throw new Error(`Could not create peer invite: ${error.message}`);
      }

      this._status(iceGatheringComplete
        ? 'Invite ready. Share it with one guest.'
        : 'Invite ready with gathered routes. If the guest cannot connect, configure a TURN relay.');
      return JSON.stringify({
        version: 1,
        type: 'offer',
        room: this.roomId,
        id: peerId,
        host: this.userId,
        name: this.name,
        color: this.color,
        passwordRequired: Boolean(this.password),
        sdp: pc.localDescription.sdp,
      });
    },

    async createAnswer(signalText, settings) {
      const signal = this._parseSignal(signalText, 'offer');
      const options = settings || {};
      if (this.active || this.connecting) throw new Error('Disconnect from the current peer session first.');
      if (signal.passwordRequired && !options.password) throw new Error('This room requires a password.');
      const pc = this._newConnection(options);
      this.isHost = false;
      this.active = false;
      this.connecting = true;
      this.roomId = signal.room;
      this.name = options.name || 'Captain';
      this.color = options.color || '#38bdf8';
      this.password = options.password || '';
      this.userId = signal.id;
      this.errorReason = null;
      const context = {
        pc,
        channel: null,
        hostId: signal.host,
        guestId: signal.id,
        password: this.password,
      };
      this.guestConnection = context;
      let iceGatheringComplete = true;
      pc.ondatachannel = (event) => this._attachGuestChannel(context, event.channel);
      pc.onconnectionstatechange = () => {
        if (this.guestConnection !== context) return;
        if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
          this._leaveGuest(this.errorReason || 'Direct peer connection failed. Try another network or configure a TURN relay.');
        }
      };
      pc.oniceconnectionstatechange = () => {
        if (this.guestConnection === context && pc.iceConnectionState === 'failed') {
          this.errorReason = 'ICE route failed. Try another network or configure a TURN relay for restrictive NAT/firewall setups.';
          this._status(this.errorReason);
        }
      };
      this._status('Reading invite and gathering a direct connection…');

      try {
        await pc.setRemoteDescription({ type: 'offer', sdp: signal.sdp });
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        this._status('Gathering network routes for the answer…');
        iceGatheringComplete = await this._waitForIceGathering(pc);
        if (!pc.localDescription.sdp.includes('a=candidate:')) {
          throw new Error('No ICE candidates were gathered. Check that STUN traffic is allowed on this network.');
        }
      } catch (error) {
        this._leaveGuest(`Could not answer invite: ${error.message}`);
        throw new Error(`Could not answer invite: ${error.message}`);
      }

      this._status(iceGatheringComplete
        ? 'Answer ready. Send it to the room host to finish connecting.'
        : 'Answer ready with gathered routes. Send it to the host; use TURN if connection fails.');
      return JSON.stringify({
        version: 1,
        type: 'answer',
        room: signal.room,
        id: signal.id,
        sdp: pc.localDescription.sdp,
      });
    },

    async applyAnswer(signalText) {
      const signal = this._parseSignal(signalText, 'answer');
      if (!this.isHost || signal.room !== this.roomId) {
        throw new Error('That answer does not belong to the room you are hosting.');
      }
      const context = this.hostConnections.get(signal.id);
      if (!context) throw new Error('No pending invite matches this answer. Make a fresh invite code and try again.');
      if (context.pc.signalingState !== 'have-local-offer') {
        throw new Error('This invite has already been answered or is no longer pending.');
      }
      try {
        await context.pc.setRemoteDescription({ type: 'answer', sdp: signal.sdp });
      } catch (error) {
        throw new Error(`Could not apply guest answer: ${error.message}`);
      }
      this._status('Answer accepted. Establishing direct peer connection…');
    },

    _parseSignal(text, expectedType) {
      let signal;
      try {
        signal = JSON.parse((text || '').trim());
      } catch (error) {
        throw new Error('Paste a valid invite or answer code first.');
      }
      if (!signal || signal.version !== 1 || signal.type !== expectedType ||
          typeof signal.room !== 'string' || typeof signal.id !== 'string' ||
          typeof signal.sdp !== 'string' || signal.sdp.length > 50000) {
        throw new Error(`This is not a valid Saltwake ${expectedType} code.`);
      }
      if (!signal.sdp.includes('a=ice-ufrag:') || !signal.sdp.includes('a=candidate:')) {
        throw new Error(`The ${expectedType} is missing gathered ICE candidates. Generate a fresh code and copy it completely.`);
      }
      if (expectedType === 'offer' && typeof signal.host !== 'string') {
        throw new Error('The invite code is incomplete.');
      }
      return signal;
    },

    _watchHostConnection(context) {
      context.pc.onconnectionstatechange = () => {
        if (context.pc.connectionState === 'failed' || context.pc.connectionState === 'closed') {
          const failed = context.pc.connectionState === 'failed';
          this._removeHostConnection(context);
          if (failed) {
            this._status('Direct peer connection failed. This network may require a user-supplied TURN relay; none is built into this static site.');
          }
        }
      };
      context.pc.oniceconnectionstatechange = () => {
        if (context.pc.iceConnectionState === 'failed') {
          this._status('ICE route failed. Try another network or configure a TURN relay for restrictive NAT/firewall setups.');
        }
      };
    },

    _attachHostChannel(context, channel) {
      context.channel = channel;
      channel.onmessage = (event) => {
        let packet;
        try {
          packet = JSON.parse(event.data);
        } catch (error) {
          console.warn('Ignoring malformed peer message:', error);
          return;
        }
        this._handleHostPacket(context, packet);
      };
      channel.onclose = () => this._removeHostConnection(context);
    },

    _attachGuestChannel(context, channel) {
      context.channel = channel;
      channel.onopen = () => {
        this._send(channel, {
          type: 'join',
          password: context.password,
          name: this.name,
          color: this.color,
          appearance: this.latestState.appearance,
        });
      };
      channel.onmessage = (event) => {
        let packet;
        try {
          packet = JSON.parse(event.data);
        } catch (error) {
          console.warn('Ignoring malformed host message:', error);
          return;
        }
        this._handleGuestPacket(context, packet);
      };
      channel.onclose = () => {
        if (this.guestConnection === context) this._leaveGuest(this.errorReason || 'Peer connection closed.');
      };
    },

    _send(channel, packet) {
      if (channel && channel.readyState === 'open') channel.send(JSON.stringify(packet));
    },

    _localPlayer() {
      return { id: this.userId, ...this.latestState, name: this.name, color: this.color };
    },

    _hostPeersSnapshot() {
      const snapshot = [this._localPlayer()];
      this.hostConnections.forEach((context) => {
        if (context.authenticated) {
          snapshot.push({ id: context.id, ...context.state, name: context.name, color: context.color });
        }
      });
      return snapshot;
    },

    _handleHostPacket(context, packet) {
      if (!packet || typeof packet.type !== 'string') return;
      if (!context.authenticated) {
        if (packet.type !== 'join') return;
        if ((packet.password || '') !== this.password) {
          this._send(context.channel, { type: 'error', message: 'Room password is incorrect.' });
          window.setTimeout(() => this._removeHostConnection(context), 250);
          return;
        }
        context.authenticated = true;
        context.name = typeof packet.name === 'string' ? packet.name.slice(0, 22) : 'Captain';
        context.color = /^#[0-9a-f]{6}$/i.test(packet.color || '') ? packet.color : '#38bdf8';
        context.state = { appearance: cleanAppearance(packet.appearance) };
        const player = { id: context.id, ...context.state, name: context.name, color: context.color };
        this.peers.set(context.id, player);
        this._send(context.channel, {
          type: 'welcome',
          selfId: context.id,
          peers: this._hostPeersSnapshot().filter((peer) => peer.id !== context.id),
        });
        this._broadcast({ type: 'peer_joined', player }, context.id);
        this._emit('mp-peers-updated');
        this._status('Guest connected directly.');
        return;
      }

      if (packet.type === 'state') {
        context.state = cleanState(packet.state);
        const player = { id: context.id, ...context.state, name: context.name, color: context.color };
        this.peers.set(context.id, player);
        this._broadcast({ type: 'peer_state', player }, context.id);
        this._schedulePeerUpdate();
      } else if (packet.type === 'chat') {
        this._deliverChat({
          id: context.id,
          name: context.name,
          color: context.color,
          text: typeof packet.text === 'string' ? packet.text.trim().slice(0, 140) : '',
        });
      } else if (packet.type === 'profile') {
        context.name = typeof packet.name === 'string' ? packet.name.slice(0, 22) : context.name;
        context.color = /^#[0-9a-f]{6}$/i.test(packet.color || '') ? packet.color : context.color;
        context.state.appearance = cleanAppearance(packet.appearance);
        const player = { id: context.id, ...context.state, name: context.name, color: context.color };
        this.peers.set(context.id, player);
        this._broadcast({ type: 'peer_state', player }, context.id);
        this._schedulePeerUpdate();
      } else if (packet.type === 'action' && isAllowedGameAction(packet.action, packet.relay)) {
        const player = {
          id: context.id,
          ...context.state,
          name: context.name,
          color: context.color,
          action: packet.action,
          relay: packet.action === 'relay' ? packet.relay : undefined,
        };
        this._broadcast({ type: 'peer_action', player }, context.id);
        this._emit('mp-action', { player });
      }
    },

    _handleGuestPacket(context, packet) {
      if (!packet || typeof packet.type !== 'string') return;
      if (packet.type === 'error') {
        this.errorReason = packet.message || 'The host rejected the connection.';
        this._status(this.errorReason);
        if (context.channel) context.channel.close();
        return;
      }
      if (packet.type === 'welcome') {
        this.userId = packet.selfId || context.guestId;
        this.active = true;
        this.connecting = false;
        this.peers.clear();
        (Array.isArray(packet.peers) ? packet.peers : []).forEach((peer) => {
          if (peer && typeof peer.id === 'string') this.peers.set(peer.id, peer);
        });
        this._emit('mp-peers-updated');
        this._status('Connected directly to room host.');
      } else if (packet.type === 'peer_joined' && packet.player && typeof packet.player.id === 'string') {
        this.peers.set(packet.player.id, packet.player);
        this._emit('mp-peers-updated');
      } else if (packet.type === 'peer_state' && packet.player && typeof packet.player.id === 'string') {
        this.peers.set(packet.player.id, packet.player);
        this._schedulePeerUpdate();
      } else if (packet.type === 'peer_left') {
        this.peers.delete(packet.id);
        this._emit('mp-peers-updated');
      } else if (packet.type === 'chat' && packet.message) {
        this._receiveChat(packet.message);
      } else if (packet.type === 'peer_action' && packet.player &&
          typeof packet.player.id === 'string' &&
          isAllowedGameAction(packet.player.action, packet.player.relay)) {
        const player = {
          id: packet.player.id,
          ...cleanState(packet.player),
          name: typeof packet.player.name === 'string' ? packet.player.name.slice(0, 22) : 'Captain',
          color: /^#[0-9a-f]{6}$/i.test(packet.player.color || '') ? packet.player.color : '#38bdf8',
          action: packet.player.action,
          relay: packet.player.action === 'relay' ? packet.player.relay : undefined,
        };
        this._emit('mp-action', { player });
      }
    },

    _broadcast(packet, excludeId) {
      this.hostConnections.forEach((context, id) => {
        if (id !== excludeId && context.authenticated) this._send(context.channel, packet);
      });
    },

    _removeHostConnection(context) {
      if (this.hostConnections.get(context.id) !== context) return;
      this.hostConnections.delete(context.id);
      if (context.authenticated) {
        this.peers.delete(context.id);
        this._broadcast({ type: 'peer_left', id: context.id });
        this._emit('mp-peers-updated');
      }
      if (context.pc.connectionState !== 'closed') context.pc.close();
    },

    _leaveGuest(reason) {
      const context = this.guestConnection;
      if (!context) return;
      this.guestConnection = null;
      this.active = false;
      this.connecting = false;
      this.userId = null;
      this.peers.clear();
      this._emit('mp-peers-updated');
      if (context.pc.connectionState !== 'closed') context.pc.close();
      this._status(reason || 'Disconnected from peer.');
    },

    broadcastShipState(payload) {
      const state = cleanState(payload);
      if (this.isHost && this.active) {
        this.latestState = state;
        const player = this._localPlayer();
        this._broadcast({ type: 'peer_state', player });
      } else if (this.active && this.guestConnection) {
        this._send(this.guestConnection.channel, { type: 'state', state });
      }
    },

    broadcastGameAction(action, relay) {
      if (!this.active || !isAllowedGameAction(action, relay)) return;
      const player = { ...this._localPlayer(), action, relay: action === 'relay' ? relay : undefined };
      if (this.isHost) {
        this._broadcast({ type: 'peer_action', player });
      } else if (this.guestConnection) {
        this._send(this.guestConnection.channel, { type: 'action', action, relay });
      }
    },

    sendChatMessage(captainName, color, text) {
      const cleanMessage = typeof text === 'string' ? text.trim().slice(0, 140) : '';
      if (!cleanMessage || !this.active) return;
      if (this.isHost) {
        this._deliverChat({
          id: this.userId,
          name: this.name,
          color: this.color,
          text: cleanMessage,
        });
      } else if (this.guestConnection) {
        this._send(this.guestConnection.channel, { type: 'chat', text: cleanMessage });
      }
    },

    updateProfile(name, color, appearance) {
      this.name = typeof name === 'string' ? name.slice(0, 22) : this.name;
      this.color = /^#[0-9a-f]{6}$/i.test(color || '') ? color : this.color;
      this.latestState.appearance = cleanAppearance(appearance);
      if (this.isHost && this.active) {
        this._broadcast({ type: 'peer_state', player: this._localPlayer() });
      } else if (this.active && this.guestConnection) {
        this._send(this.guestConnection.channel, {
          type: 'profile',
          name: this.name,
          color: this.color,
          appearance: this.latestState.appearance,
        });
      }
    },

    _deliverChat(message) {
      if (!message.text) return;
      this._receiveChat(message);
      this._broadcast({ type: 'chat', message });
    },

    _receiveChat(message) {
      this.chatMessages.push(message);
      this.chatMessages = this.chatMessages.slice(-30);
      this._emit('mp-chat-updated');
    },

    leave() {
      this.errorReason = null;
      if (this.isHost) {
        const connections = Array.from(this.hostConnections.values());
        this.hostConnections.clear();
        connections.forEach((context) => {
          if (context.pc.connectionState !== 'closed') context.pc.close();
        });
      }
      if (this.guestConnection) {
        const context = this.guestConnection;
        this.guestConnection = null;
        if (context.pc.connectionState !== 'closed') context.pc.close();
      }
      this.active = false;
      this.connecting = false;
      this.isHost = false;
      this.userId = null;
      this.roomId = null;
      this.password = '';
      this.peers.clear();
      this._emit('mp-peers-updated');
      this._status('Disconnected from peers.');
    },
  };

  window.MultiplayerBridge = bridge;
  bridge._status('Ready for peer connection');
})();
