#!/bin/bash

# 创建ssl目录（如果不存在）
mkdir -p ssl

# 生成自签名SSL证书
openssl req -x509 -newkey rsa:4096 -keyout ssl/key.pem -out ssl/cert.pem -days 365 -nodes

echo "SSL证书已生成在ssl目录下"
