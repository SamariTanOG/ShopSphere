# ShopSphere Kubernetes Deployment Guide

## 1. Build Individual Container Images

From the repository root (`ShopSphere/`):

```powershell
# Frontend (for Ingress same-origin `/api` routing, pass empty VITE_API_BASE_URL="")
docker build -t shopsphere/web:latest --build-arg VITE_API_BASE_URL="" ./Web

# Backend Microservices (build context is ./Backend so shared/ is included)
docker build -f Backend/microservices/auth_service/Dockerfile         -t shopsphere/auth-service:latest         ./Backend
docker build -f Backend/microservices/catalog_service/Dockerfile      -t shopsphere/catalog-service:latest      ./Backend
docker build -f Backend/microservices/order_service/Dockerfile        -t shopsphere/order-service:latest        ./Backend
docker build -f Backend/microservices/payment_service/Dockerfile      -t shopsphere/payment-service:latest      ./Backend
docker build -f Backend/microservices/notification_service/Dockerfile -t shopsphere/notification-service:latest ./Backend
docker build -f Backend/microservices/gateway/Dockerfile              -t shopsphere/api-gateway:latest          ./Backend
```

*(If using **Minikube**, run `minikube image load shopsphere/<image>:latest`; if using **Kind**, run `kind load docker-image shopsphere/<image>:latest`.)*

## 2. Deploy to Kubernetes

```powershell
kubectl apply -k k8s/
kubectl get pods -n shopsphere
```

## 3. Access Services

- **Via Ingress (`shopsphere.local`):** Add `127.0.0.1 shopsphere.local` to your hosts file (with NGINX Ingress Controller enabled).
- **Via Port-Forward (Quick Local Test):**
  ```powershell
  kubectl port-forward -n shopsphere svc/web 5173:80
  kubectl port-forward -n shopsphere svc/api-gateway 8000:8000
  kubectl port-forward -n shopsphere svc/jaeger 16686:16686
  kubectl port-forward -n shopsphere svc/rabbitmq 15672:15672
  ```

> **Production Note:** Each stateful microservice currently uses a `ReadWriteOnce` PVC with SQLite (`replicas: 1`). To scale stateful services horizontally (`replicas > 1`), replace the `*_DATABASE_URL` entries in `01-configmap-secret.yaml` with external PostgreSQL (`postgresql+asyncpg://...`) connection strings.
