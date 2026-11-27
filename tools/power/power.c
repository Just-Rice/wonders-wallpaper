// power <seconds>: average CPU, GPU and DRAM power (watts) of the whole Mac over the given time, from the
// IOReport "Energy Model" channels (the counters powermetrics and macmon read; no admin rights needed).
#include <CoreFoundation/CoreFoundation.h>
#include <dlfcn.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
typedef CFMutableDictionaryRef (*CopyGroup)(CFStringRef, CFStringRef, uint64_t, uint64_t, uint64_t);
typedef void *(*CreateSub)(void *, CFMutableDictionaryRef, CFMutableDictionaryRef *, uint64_t, CFTypeRef);
typedef CFDictionaryRef (*CreateSamples)(void *, CFMutableDictionaryRef, CFTypeRef);
typedef CFDictionaryRef (*CreateDelta)(CFDictionaryRef, CFDictionaryRef, CFTypeRef);
typedef CFStringRef (*GetStr)(CFDictionaryRef);
typedef int64_t (*GetInt)(CFDictionaryRef, int32_t);
int main(int argc, char **argv) {
  double secs = argc > 1 ? atof(argv[1]) : 10;
  void *h = dlopen("/usr/lib/libIOReport.dylib", RTLD_NOW);
  if (!h) { fprintf(stderr, "no IOReport\n"); return 1; }
  CopyGroup copyGroup = dlsym(h, "IOReportCopyChannelsInGroup");
  CreateSub createSub = dlsym(h, "IOReportCreateSubscription");
  CreateSamples samples = dlsym(h, "IOReportCreateSamples");
  CreateDelta delta = dlsym(h, "IOReportCreateSamplesDelta");
  GetStr chName = dlsym(h, "IOReportChannelGetChannelName"), unit = dlsym(h, "IOReportChannelGetUnitLabel");
  GetInt intValue = dlsym(h, "IOReportSimpleGetIntegerValue");
  CFMutableDictionaryRef ch = copyGroup(CFSTR("Energy Model"), NULL, 0, 0, 0), subbed = NULL;
  void *sub = createSub(NULL, ch, &subbed, 0, NULL);
  CFDictionaryRef a = samples(sub, subbed, NULL);
  usleep((useconds_t)(secs * 1e6));
  CFDictionaryRef b = samples(sub, subbed, NULL), d = delta(a, b, NULL);
  CFArrayRef arr = CFDictionaryGetValue(d, CFSTR("IOReportChannels"));
  double cpu = 0, gpu = 0, dram = 0;
  for (CFIndex i = 0; arr && i < CFArrayGetCount(arr); i++) {
    CFDictionaryRef s = CFArrayGetValueAtIndex(arr, i);
    char name[128] = "", u[16] = "";
    CFStringGetCString(chName(s), name, sizeof name, kCFStringEncodingUTF8);
    CFStringRef ul = unit(s); if (ul) CFStringGetCString(ul, u, sizeof u, kCFStringEncodingUTF8);
    double v = (double)intValue(s, 0), k = !strcmp(u, "mJ") ? 1e-3 : !strcmp(u, "uJ") ? 1e-6 : !strcmp(u, "nJ") ? 1e-9 : 0;
    double w = v * k / secs;
    if (getenv("ALL") && (strstr(name,"Energy")||!strcmp(name,"GPU")||!strcmp(name,"DRAM")||!strcmp(name,"PCPU")||!strcmp(name,"ECPU"))) printf("  %s raw=%lld %.3f W (%s)\n", name, (long long)intValue(s,0), w, u);
    if (!strcmp(name, "CPU Energy")) cpu = w;
    else if (!strncmp(name, "GPU Energy", 10) || !strcmp(name, "GPU")) gpu += w;
    else if (!strcmp(name, "DRAM")) dram = w;
  }
  printf("{\"cpuW\":%.3f,\"gpuW\":%.3f,\"dramW\":%.3f}\n", cpu, gpu, dram);
  return 0;
}
