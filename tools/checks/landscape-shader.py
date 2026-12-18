# Compile and link the exact in-game fragment shader in an EGL/OpenGL ES context.
import ctypes as C, os, re
from pathlib import Path
os.environ.setdefault('EGL_PLATFORM','surfaceless')
E=C.CDLL('libEGL.so.1'); G=C.CDLL('libGLESv2.so.2')
I=C.c_int; U=C.c_uint; P=C.c_void_p
def f(lib,name,ret,args):
    fn=getattr(lib,name); fn.restype=ret; fn.argtypes=args; return fn
getDisplay=f(E,'eglGetDisplay',P,[P])
initialize=f(E,'eglInitialize',U,[P,C.POINTER(I),C.POINTER(I)])
bind=f(E,'eglBindAPI',U,[U])
choose=f(E,'eglChooseConfig',U,[P,C.POINTER(I),C.POINTER(P),I,C.POINTER(I)])
surface=f(E,'eglCreatePbufferSurface',P,[P,P,C.POINTER(I)])
context=f(E,'eglCreateContext',P,[P,P,P,C.POINTER(I)])
current=f(E,'eglMakeCurrent',U,[P,P,P,P])
d=getDisplay(None);major=I();minor=I();assert initialize(d,C.byref(major),C.byref(minor)),'EGL initialization failed'
assert bind(0x30A0)
attrs=(I*13)(0x3033,1,0x3040,4,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3038)
cfg=P();n=I();assert choose(d,attrs,C.byref(cfg),1,C.byref(n)) and n.value
s=surface(d,cfg,(I*5)(0x3057,32,0x3056,4,0x3038))
c=context(d,cfg,None,(I*3)(0x3098,2,0x3038));assert c and s and current(d,s,s,c)
create=f(G,'glCreateShader',U,[U]);source=f(G,'glShaderSource',None,[U,I,C.POINTER(C.c_char_p),C.POINTER(I)])
compile_=f(G,'glCompileShader',None,[U]);shaderiv=f(G,'glGetShaderiv',None,[U,U,C.POINTER(I)])
shaderlog=f(G,'glGetShaderInfoLog',None,[U,I,C.POINTER(I),C.c_char_p])
program=f(G,'glCreateProgram',U,[]);attach=f(G,'glAttachShader',None,[U,U]);link=f(G,'glLinkProgram',None,[U])
programiv=f(G,'glGetProgramiv',None,[U,U,C.POINTER(I)])
programlog=f(G,'glGetProgramInfoLog',None,[U,I,C.POINTER(I),C.c_char_p])
def shader(kind,src):
    sh=create(kind); data=src.encode();p=C.c_char_p(data)
    source(sh,1,C.byref(p),None);compile_(sh)
    status=I();shaderiv(sh,0x8B81,C.byref(status))
    if not status.value:
        msg=C.create_string_buffer(16000); shaderlog(sh,16000,None,msg);raise RuntimeError(msg.value.decode())
    return sh

def verify(label,vs,fs):
    p=program();attach(p,shader(0x8B31,vs));attach(p,shader(0x8B30,fs));link(p);ok=I();programiv(p,0x8B82,C.byref(ok))
    if not ok.value:
        msg=C.create_string_buffer(16000);programlog(p,16000,None,msg);raise RuntimeError(msg.value.decode())
    print('OK:',label)
js=(Path(__file__).resolve().parents[2]/'src/world/terrain.js').read_text()
v=js.split('vertexShader: `',1)[1].split('`,',1)[0]
frag=js.split('fragmentShader: `',1)[1].split('`,',1)[0]
# Three supplies declarations and includes in ShaderMaterial; compile actual
# custom shader body with those library-only output chunks omitted.
v='precision highp float; attribute vec3 position; attribute vec2 uv; uniform mat4 projectionMatrix,modelViewMatrix;\n'+v
frag='precision highp float;\n'+re.sub(r'#include <[^>]+>','',frag)
verify('river shader body (OpenGL ES 2.0)',v,frag)
body=js.split('vec2 fromBoard = max(abs(vLandscapeXZ',1)[1].split('\\n#include <opaque_fragment>',1)[0]
body='vec2 fromBoard = max(abs(vLandscapeXZ'+body.replace('\\n','\n')
verify('landscape haze GLSL injection',
  'attribute vec3 position; varying vec2 vLandscapeXZ; void main(){vLandscapeXZ=position.xz;gl_Position=vec4(position,1.0);}',
  'precision highp float; varying vec2 vLandscapeXZ; uniform vec4 uLandscapeRect,uLandscapeMist;uniform float uLandscapePad;void main(){vec3 outgoingLight=vec3(.4);'+body+'gl_FragColor=vec4(outgoingLight,1.0);}')
