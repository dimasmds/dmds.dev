import { type LightJob, type LightResult, unpack } from './unpackLight'

const reply = (result: LightResult | 'ready', transfer: Transferable[] = []) => postMessage(result, { transfer })
addEventListener('message', async ({ data: job }: MessageEvent<LightJob>) => {
  try {
    const result = await unpack(job)
    reply({ id: job.id, ...result }, [result.data.buffer])
  } catch (error) {
    reply({ id: job.id, width: 0, height: 0, error: String(error) })
  }
})
reply('ready')
