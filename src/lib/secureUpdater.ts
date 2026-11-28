import { Channel, Resource, invoke } from '@tauri-apps/api/core'
import type { DownloadEvent, Update } from '@tauri-apps/plugin-updater'

export class SecureUpdate extends Resource {
  readonly version: string
  private downloadedBytes: Resource | null = null

  constructor(metadata: ConstructorParameters<typeof Update>[0]) {
    super(metadata.rid)
    this.version = metadata.version
  }

  async download(
    onEvent?: (event: DownloadEvent) => void,
    options?: { timeout?: number },
  ): Promise<void> {
    const channel = new Channel<DownloadEvent>()
    if (onEvent) channel.onmessage = onEvent
    const rid = await invoke<number>('download_secure_update', {
      rid: this.rid,
      onEvent: channel,
      timeout: options?.timeout,
    })
    await this.downloadedBytes?.close().catch(() => {})
    this.downloadedBytes = new Resource(rid)
  }

  async install(): Promise<void> {
    if (!this.downloadedBytes) throw new Error('Update.install called before Update.download')
    await invoke('install_secure_update', {
      updateRid: this.rid,
      bytesRid: this.downloadedBytes.rid,
    })
    this.downloadedBytes = null
  }

  override async close(): Promise<void> {
    try {
      await this.downloadedBytes?.close()
      this.downloadedBytes = null
    } finally {
      await super.close()
    }
  }
}

export async function checkSecureUpdate(): Promise<SecureUpdate | null> {
  const metadata = await invoke<ConstructorParameters<typeof Update>[0] | null>(
    'check_secure_update',
  )
  return metadata ? new SecureUpdate(metadata) : null
}
