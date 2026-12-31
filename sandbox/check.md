import * as k8sApi from '@kubernetes/client-node'

const kc = new K8sApi.KubeConfig()

export const k8scoreV1Api = kc.makeapiclient(k8sapi.corev1api)


export async function createPod(sandboxId, projectId) {
    const podManifest: {
        metadata:{
            name: `sandbox-pod-${sandboxId}`,
            labels: {
                sandboxId: sandboxId
            }
        },
        spec: {
            volumes: [
                {
                    name: 'workspace-volume',
                    emptyDir: {}
                }
            ],
            initContainers: [
                {
                    name: init-container,
                    image: "template"
                    imagePullPolicy: "IfNotPresent",
                    command: ['sh', '-c', 'cp -r /workspace/. /seed/'],
                    volumeMounts: [
                        {
                            name: 'workspace-volume',
                            mountPath: '/seed'
                        }
                    ]
                }
            ],
            containers: [
                {
                    name: sandbox-container,
                    image: "template",
                    imagePullPolicy: "ifnotpresent",
                    ports: [{containerPort: 5173, name: "http"}],
                    resources: {
                        limits: { cpu: "500m", memory: "1Gi" },
                        requests: { cpu: "250m", memory: "500Mi" }
                    },
                    volumeMounts: [
                        {
                            name: 'workspace-volume',
                            mountPath: '/workspace'
                        }
                    ]
                },
                {
                    name: agent-container,
                    image: "agent",
                    imagePullPolicy: "ifnotpresent",
                    ports: [{containerPort: 3000, name: "http"}],
                    resources: {
                        limits: { cpu: "500m", memory: "1Gi" },
                        requests: { cpu: "250m", memory: "500Mi" }
                    },
                    volumeMounts: [
                        {
                            name: 'workspace-volume',
                            mountPath: '/workspace'
                        }
                    ]
                },
                {
                    name: sync-agent-container,
                    image: "sync-agent",
                    imagePullPolicy: "ifnotpresent",
                    ports: [{containerPort: 4000, name: "http"}],
                    resources: {
                        limits: { cpu: "500m", memory: "1Gi" },
                        requests: { cpu: "250m", memory: "500Mi" }
                    },
                    volumeMounts: [
                        {
                            name: 'workspace-volume',
                            mountPath: '/workspace'
                        }
                    ],
                    env: [
                        {
                            name: "PROJECT_ID",
                            value: projectId
                        }
                    ]
                }
            ]
        }
    }

    const response = await k8sCoreV1Api.createNamespacePod({
        namespace: "default",
        body: podManifest
    })

    return response
}

export async function deletePod(sandboxId) {
    const response = await k8sCoreV1Api.deleteNamespacePod({
        namespace: 'default',
        name: `sandbox-pod-${sandboxId}`
    }, {
        gracePeriodSeconds: 0,
    })

    return response
}





export const createService(sandboxid) {
    const serviceManifest = {
        metadata: {
            name: `sandbox-servce-${sandboxid}`,
            labels: {
                sandboxId: sandboxId
            }
        },
        spec: [
            selector: {
                sandboxId: sandboxId
            },
            ports: [
                {
                    name: "http",
                    port: 80,
                    targetPort: 5173,
                    protocol: "TCP"
                },
                {
                    name: "agent-http",
                    port: 3000,
                    targetPort: 3000,
                    protocol: "TCP"
                }
            ],
            type: "ClusterIp"
        ]
    }
    const res = k8sv1coreApi.createNamespacedService({
        namespace: 'default',
        body: serviceManifest
    })

    return res;
}



apiVersion: apps/v1
kind: deplopyment
metadata:
    name: ai-deployment
    labels:
        name: ai-deployment
spec:
    replicas: 2
    selector: 
        matchLabels: 
            app: ai-server
    template:
        metadata:
            labels:
                app: ai-server
        spec:
            containers:
            - image: ai-orchestration
               name: ai-server
               resources:
                    requests:
                        cpu '250m'
                        memory: "128M"
                    limits: 
                        cpu '500m'
                        memory: "256M"
                env: 
                - name: GEMINI_API_KEY
                valueFrom: 
                    secretKeyRef:
                        name: ai-secret
                        key: GEMINI_API_KEY
                