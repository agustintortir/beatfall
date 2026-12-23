// Beatfall listener: hears what Windows is playing (WASAPI loopback) and writes it to stdout.
// It never records to disk, never opens a microphone (render endpoints only) and never touches the network.
//
// Output, repeated: [int32 sample rate][int32 sample count][float32 mono samples...]
// Exit codes: 0 = stdin closed (Beatfall quit), 1 = error, 2 = the audio devices changed (Beatfall starts it again).
using System;
using System.Collections.Generic;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading;

[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDeviceEnumerator { }
[ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDeviceEnumerator {
  [PreserveSig] int EnumAudioEndpoints(int flow, int state, out IMMDeviceCollection c);
  [PreserveSig] int GetDefaultAudioEndpoint(int flow, int role, out IMMDevice d);
}
[ComImport, Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDeviceCollection {
  [PreserveSig] int GetCount(out uint n);
  [PreserveSig] int Item(uint i, out IMMDevice d);
}
[ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDevice {
  [PreserveSig] int Activate(ref Guid id, int ctx, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o);
  [PreserveSig] int OpenPropertyStore(int access, out IntPtr store);
  [PreserveSig] int GetId([MarshalAs(UnmanagedType.LPWStr)] out string id);
}
[ComImport, Guid("1CB9AD4C-DBFA-4C32-B178-C2F568A703B2"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioClient {
  [PreserveSig] int Initialize(int mode, int flags, long duration, long period, IntPtr format, IntPtr session);
  [PreserveSig] int GetBufferSize(out uint n);
  [PreserveSig] int GetStreamLatency(out long l);
  [PreserveSig] int GetCurrentPadding(out uint n);
  [PreserveSig] int IsFormatSupported(int mode, IntPtr f, out IntPtr closest);
  [PreserveSig] int GetMixFormat(out IntPtr f);
  [PreserveSig] int GetDevicePeriod(out long def, out long min);
  [PreserveSig] int Start();
  [PreserveSig] int Stop();
  [PreserveSig] int Reset();
  [PreserveSig] int SetEventHandle(IntPtr h);
  [PreserveSig] int GetService(ref Guid id, [MarshalAs(UnmanagedType.IUnknown)] out object o);
}
[ComImport, Guid("C8ADBD64-E71E-48A0-A4DE-185C395CD317"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioCaptureClient {
  [PreserveSig] int GetBuffer(out IntPtr data, out uint frames, out uint flags, out ulong pos, out ulong qpc);
  [PreserveSig] int ReleaseBuffer(uint frames);
  [PreserveSig] int GetNextPacketSize(out uint frames);
}

/* One output device, mixed down to mono. */
class Tap {
  const int Loopback = 0x20000, Silent = 2;
  readonly IAudioCaptureClient capture; readonly int hz, align, bits, second;
  byte[] raw = new byte[0]; readonly float[] one = new float[1];
  public byte[] Buf = new byte[0]; public int Len; public double Energy;
  public int Hz { get { return hz; } }

  static void Check(int hr) { if (hr < 0) throw new Exception("0x" + hr.ToString("X8")); }

  public Tap(IMMDevice device) {
    var id = typeof(IAudioClient).GUID; object o; IntPtr f;
    Check(device.Activate(ref id, 23, IntPtr.Zero, out o)); var client = (IAudioClient)o;
    Check(client.GetMixFormat(out f));                       // WAVEFORMATEX
    hz = Marshal.ReadInt32(f, 4); align = Marshal.ReadInt16(f, 12); bits = Marshal.ReadInt16(f, 14); second = Marshal.ReadInt16(f, 2) > 1 ? 1 : 0;
    Check(client.Initialize(0, Loopback, 1000000, 0, f, IntPtr.Zero)); Marshal.FreeCoTaskMem(f);
    id = typeof(IAudioCaptureClient).GUID; Check(client.GetService(ref id, out o)); capture = (IAudioCaptureClient)o;
    Check(client.Start());
  }

  /* Reads everything pending. False: the device is gone. */
  public bool Pull() {
    Len = 0; double sum = 0; int count = 0; uint next;
    if (capture.GetNextPacketSize(out next) < 0) return false;
    while (next > 0) {
      IntPtr data; uint frames, flags; ulong pos, qpc;
      if (capture.GetBuffer(out data, out frames, out flags, out pos, out qpc) < 0) return false;
      int bytes = (int)frames * align, need = Len + (int)frames * 4; bool silent = (flags & Silent) != 0;
      if (raw.Length < bytes) raw = new byte[bytes];
      if (Buf.Length < need) Array.Resize(ref Buf, need * 2);
      if (!silent) Marshal.Copy(data, raw, 0, bytes);
      for (int i = 0; i < frames; i++) {
        int at = i * align; float v = 0;
        if (!silent) {
          if (bits == 32) v = (BitConverter.ToSingle(raw, at) + BitConverter.ToSingle(raw, at + second * 4)) * .5f;
          else if (bits == 16) v = (BitConverter.ToInt16(raw, at) + BitConverter.ToInt16(raw, at + second * 2)) / 65536f;
        }
        sum += v * v; count++; one[0] = v; Buffer.BlockCopy(one, 0, Buf, Len, 4); Len += 4;
      }
      capture.ReleaseBuffer(frames);
      if (capture.GetNextPacketSize(out next) < 0) return false;
    }
    Energy += ((count > 0 ? sum / count : 0) - Energy) * .04;
    return true;
  }
}

static class Program {
  [DllImport("winmm.dll")] static extern int timeBeginPeriod(int ms);

  /* Signature of the active outputs (default first); also fills the list if there is one. */
  static string Devices(IMMDeviceEnumerator all, List<IMMDevice> list) {
    string sign = "", id; IMMDevice d; IMMDeviceCollection found; uint n;
    if (all.GetDefaultAudioEndpoint(0, 0, out d) >= 0) { d.GetId(out id); sign = id + ">"; }
    all.EnumAudioEndpoints(0, 1, out found); found.GetCount(out n);
    for (uint i = 0; i < n; i++) {
      found.Item(i, out d); d.GetId(out id);
      if (list != null) { if (sign.StartsWith(id + ">")) list.Insert(0, d); else list.Add(d); }
      sign += id + "|";
    }
    return sign;
  }

  static void Send(Stream o, int hz, byte[] data, int len) {
    o.Write(BitConverter.GetBytes(hz), 0, 4); o.Write(BitConverter.GetBytes(len / 4), 0, 4); o.Write(data, 0, len); o.Flush();
  }

  static int Main() {
    try { return Run(); } catch (IOException) { return 0; } catch (Exception e) { Console.Error.WriteLine(e.Message); return 1; }
  }

  static int Run() {
    var stdin = Console.OpenStandardInput(); var o = Console.OpenStandardOutput();
    var watch = new Thread(() => { var b = new byte[64]; try { while (stdin.Read(b, 0, 64) > 0) { } } catch { } Environment.Exit(0); });
    watch.IsBackground = true; watch.Start(); timeBeginPeriod(1);

    var all = (IMMDeviceEnumerator)new MMDeviceEnumerator(); var devices = new List<IMMDevice>(); var sign = Devices(all, devices);
    var taps = new List<Tap>(); var failed = new List<IMMDevice>();
    foreach (var d in devices) try { taps.Add(new Tap(d)); } catch { failed.Add(d); }
    if (taps.Count == 0) throw new Exception("no audio outputs");

    var now = taps[0]; int idle = 0, turn = 0, louder = 0; var quiet = new byte[now.Hz / 200 * 4];
    Send(o, now.Hz, quiet, 4);
    while (true) {
      Thread.Sleep(5);
      var best = now;
      foreach (var t in taps) { if (!t.Pull()) return 2; if (t.Energy > best.Energy) best = t; }
      // Music may be on an output that is not the default one: follow it once it is clearly louder for a while.
      if (best != now && best.Energy > 1e-9 && best.Energy > now.Energy * 8) { if (++louder > 30) { now = best; louder = 0; } } else louder = 0;
      if (now.Len > 0) { Send(o, now.Hz, now.Buf, now.Len); idle = 0; }
      else if (++idle > 8) {                                 // nothing playing: send silence so the water settles
        int len = now.Hz / 200 * 4; if (quiet.Length < len) quiet = new byte[len]; Send(o, now.Hz, quiet, len);
      }
      if (turn % 400 == 399) for (int i = failed.Count - 1; i >= 0; i--) try { taps.Add(new Tap(failed[i])); failed.RemoveAt(i); } catch { }
      if (++turn % 200 == 0 && Devices(all, null) != sign) return 2;
    }
  }
}
