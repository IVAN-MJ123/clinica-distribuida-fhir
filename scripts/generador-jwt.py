#!/usr/bin/env python3
import jwt, time, json
SECRET = 'ClinicaDistribuida2024_ClaveSecretaSuperSegura!'
USERS = {
    'admin':     {'nombre':'Administrador','rol':'admin','scopes':['*']},
    'medico':    {'nombre':'Dr. García','rol':'medico','scopes':['medico','resultados']},
    'enfermero': {'nombre':'Enf. López','rol':'enfermero','scopes':['triage']},
    'admision':  {'nombre':'Adm. Martínez','rol':'admision','scopes':['admision']}
}
for u, data in USERS.items():
    payload = {'sub':u,'name':data['nombre'],'role':data['rol'],'scopes':data['scopes'],'iat':int(time.time()),'exp':int(time.time())+3600}
    token = jwt.encode(payload, SECRET, algorithm='HS256')
    print(f"{u}: {token}")
