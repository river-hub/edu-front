// pages/admin/medical-detail/medical-detail.js
import { baseUrl } from '../../../utils/api';
Page({

  /**
   * 页面的初始数据
   */
  data: {
    materialInfo: {},
    mediaList: [],
    mainImage: '',
    subImages: [],
    videoUrl: '',
    showVideoModal: false,
    isEditingSubImages: false,
    adminId: '', // 管理员ID，需要从登录信息中获取
    showQRCode: false,
    qrcodeUrl: '',
    fromPage: '' // 添加来源页面记录
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    if (options.id) {
      this.setData({
        materialId: options.id,
        adminId: wx.getStorageSync('adminId'),
        fromPage: options.from || '' // 记录来源页面
      });
      this.loadMaterialInfo(options.id);
    }
  },

  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady() {

  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {

  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {

  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {
    const pages = getCurrentPages();
    const prevPage = pages[pages.length - 2];
    
    if (prevPage) {
      if (this.data.fromPage === 'profile' && prevPage.route === 'pages/admin/profile/profile') {
        prevPage.loadMaterialList();
      } else if (this.data.fromPage === 'manage' && prevPage.route === 'pages/admin/medical-manage/medical-manage') {
        prevPage.loadData();
      }
    }
  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {

  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {

  },

  // 加载药材基本信息
  loadMaterialInfo(id) {
    wx.request({
      url: baseUrl+`/medMaterial/${id}`,
      method: 'GET',
      success: (res) => {
        console.log(res)
        if (res.data.status === 'SUCCESS') {
          this.setData({
            materialInfo: res.data.data
          });
          this.loadMediaInfo(id);
        }
      }
    });
  },

  // 加载药材媒体信息
  loadMediaInfo(id) {
    return new Promise((resolve, reject) => {
      wx.request({
        url: baseUrl+`/medMaterial/mediaUrl/${id}`,
        method: 'GET',
        success: (res) => {
          if (res.data.status === 'SUCCESS') {
            const mediaList = res.data.data;
            console.log('媒体列表：', res.data);
            this.setData({ mediaList }); // 保存完整的媒体列表
            
            // 处理主图
            const mainImage = mediaList.find(item => item.isPrimary === 1 && item.mediaType === 'image');
            
            // 处理副图
            const subImages = mediaList.filter(item => item.isPrimary === 0 && item.mediaType === 'image');
            
            // 处理视频
            const video = mediaList.find(item => item.mediaType === 'video');
            
            this.setData({
              mainImage: mainImage ? baseUrl+`/${mainImage.mediaUrl}` : '',
              subImages: subImages.map(img => baseUrl+`/${img.mediaUrl}`),
              videoUrl: video ? baseUrl+`/${video.mediaUrl}` : ''
            }, () => {
              resolve();
            });
          } else {
            reject(new Error('加载媒体信息失败'));
          }
        },
        fail: (err) => {
          console.error('加载媒体信息失败:', err);
          reject(err);
        }
      });
    });
  },

  // 显示视频模态框
  showVideo() {
    if (!this.data.videoUrl) {
      wx.showToast({
        title: '视频加载中...',
        icon: 'loading'
      });
      return;
    }
    
    // 直接显示视频，不需要下载到本地
    this.setData({
      showVideoModal: true
    });
  },

  // 隐藏视频模态框
  hideVideo() {
    this.setData({
      showVideoModal: false
    });
  },

  // 阻止视频容器的点击事件冒泡
  catchTapVideo() {
    return;
  },

  // 处理全屏变化
  onFullScreenChange(e) {
    const fullScreen = e.detail.fullScreen;
    if (!fullScreen) {
      this.hideVideo();
    }
  },

  // 预览图片
  previewImage(e) {
    const current = e.currentTarget.dataset.url;
    const urls = [this.data.mainImage, ...this.data.subImages];
    wx.previewImage({
      current,
      urls
    });
  },

  // 添加跳转方法
  goToProductInfo() {
    wx.navigateTo({
      url: `/pages/admin/medical-product/medical-product?id=${this.data.materialInfo.id}&baseType=${this.data.materialInfo.baseType}&area=${this.data.materialInfo.area}&address=${this.data.materialInfo.address}&contactName=${this.data.materialInfo.contactName}&contactPhone=${this.data.materialInfo.contactPhone}`
    })
  },

  goToTraceInfo() {
    wx.navigateTo({
      url: `/pages/admin/medical-trace/medical-trace?id=${this.data.materialInfo.id}&address=${this.data.materialInfo.address}&name=${this.data.materialInfo.name}&note=${this.data.materialInfo.note}&price=${this.data.materialInfo.price}&typeId=${this.data.materialInfo.typeId}&status=${this.data.materialInfo.status}`
    })
  },

  // 处理主图编辑
  handleEditMainImage() {
    // 获取主图信息
    const mainImageMedia = this.data.mediaList.find(item => 
      item.mediaType === 'image' && 
      item.isPrimary === 1
    );

    if (!mainImageMedia) {
      wx.showToast({
        title: '获取图片信息失败',
        icon: 'error'
      });
      return;
    }

    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePath = res.tempFiles[0].tempFilePath;
        wx.showLoading({ title: '上传中...' });
        
        // 上传图片到服务器
        wx.uploadFile({
          url: baseUrl+'/baseOperations/medMaterial/updatePrimaryImage',
          filePath: tempFilePath,
          name: 'newPrimaryFile',
          formData: {
            id: mainImageMedia.id,
            medMaterialId: this.data.materialId
          },
          header: {
            'content-type': 'multipart/form-data'
          },
          success: (uploadRes) => {
            try {
              const data = uploadRes.data ? JSON.parse(uploadRes.data) : null;
              console.log('上传响应数据：', data);
              if (data && data.status === 'SUCCESS') {
                // 重新加载媒体信息
                this.loadMediaInfo(this.data.materialId).then(() => {
                  wx.showToast({
                    title: '修改成功',
                    icon: 'success',
                    duration: 2000
                  });
                }).catch(error => {
                  console.error('重新加载媒体信息失败：', error);
                  wx.showToast({
                    title: '修改成功，但刷新失败',
                    icon: 'none',
                    duration: 2000
                  });
                });
              } else {
                wx.showToast({
                  title: data?.message || '修改失败',
                  icon: 'error'
                });
              }
            } catch (error) {
              console.error('解析响应数据失败：', error);
              console.log('原始响应数据：', uploadRes.data);
              wx.showToast({
                title: '服务器响应格式错误',
                icon: 'error'
              });
            }
          },
          fail: (error) => {
            console.error('上传失败：', error);
            wx.showToast({
              title: '上传失败',
              icon: 'error'
            });
          },
          complete: () => {
            wx.hideLoading();
          }
        });
      },
      fail: (error) => {
        console.error('选择图片失败：', error);
        wx.showToast({
          title: '选择图片失败',
          icon: 'error'
        });
      }
    });
  },

  // 切换副图编辑状态
  toggleEditSubImages() {
    this.setData({
      isEditingSubImages: !this.data.isEditingSubImages
    });
  },

  // 处理删除副图
  handleDeleteSubImage(e) {
    const index = e.currentTarget.dataset.index;
    const mediaItem = this.data.mediaList.find(item => 
      item.mediaType === 'image' && 
      item.isPrimary === 0 && 
      this.data.subImages[index] === baseUrl+`/${item.mediaUrl}`
    );

    if (!mediaItem) {
      wx.showToast({
        title: '获取图片信息失败',
        icon: 'error'
      });
      return;
    }

    wx.showModal({
      title: '确认删除',
      content: '确定要删除这张图片吗？',
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '删除中...' });
          wx.request({
            url: baseUrl+`/baseOperations/medMaterial/deleteMaterialMedia/${mediaItem.id}`,
            method: 'GET',
            success: (res) => {
              if (res.data.status === 'SUCCESS') {
                // 重新加载媒体信息
                this.loadMediaInfo(this.data.materialId).then(() => {
                  wx.showToast({
                    title: '删除成功',
                    icon: 'success',
                    duration: 2000
                  });
                }).catch(error => {
                  console.error('重新加载媒体信息失败：', error);
                  wx.showToast({
                    title: '删除成功，但刷新失败',
                    icon: 'none',
                    duration: 2000
                  });
                });
              } else {
                wx.showToast({
                  title: res.data.message || '删除失败',
                  icon: 'error'
                });
              }
            },
            fail: (error) => {
              console.error('删除请求失败：', error);
              wx.showToast({
                title: '删除失败',
                icon: 'error'
              });
            },
            complete: () => {
              wx.hideLoading();
            }
          });
        }
      }
    });
  },

  // 处理添加副图
  handleAddSubImage() {
    // 如果不在编辑模式，先切换到编辑模式
    if (!this.data.isEditingSubImages) {
      this.setData({
        isEditingSubImages: true
      });
      return;
    }

    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePath = res.tempFiles[0].tempFilePath;
        wx.showLoading({ title: '上传中...' });
        
        // 上传图片到服务器
        wx.uploadFile({
          url: baseUrl+'/baseOperations/medMaterial/addOtherImage',
          filePath: tempFilePath,
          name: 'newFile',
          formData: {
            medMaterialId: this.data.materialId
          },
          header: {
            'content-type': 'multipart/form-data'
          },
          success: (uploadRes) => {
            try {
              const data = uploadRes.data ? JSON.parse(uploadRes.data) : null;
              console.log('上传响应数据：', data);
              if (data && data.status === 'SUCCESS') {
                // 重新加载媒体信息
                this.loadMediaInfo(this.data.materialId).then(() => {
                  wx.showToast({
                    title: '添加成功',
                    icon: 'success',
                    duration: 2000
                  });
                }).catch(error => {
                  console.error('重新加载媒体信息失败：', error);
                  wx.showToast({
                    title: '添加成功，但刷新失败',
                    icon: 'none',
                    duration: 2000
                  });
                });
              } else {
                wx.showToast({
                  title: data?.message || '添加失败',
                  icon: 'error'
                });
              }
            } catch (error) {
              console.error('解析响应数据失败：', error);
              console.log('原始响应数据：', uploadRes.data);
              wx.showToast({
                title: '服务器响应格式错误',
                icon: 'error'
              });
            }
          },
          fail: (error) => {
            console.error('上传失败：', error);
            wx.showToast({
              title: '上传失败',
              icon: 'error'
            });
          },
          complete: () => {
            wx.hideLoading();
          }
        });
      },
      fail: (error) => {
        console.error('选择图片失败：', error);
        wx.showToast({
          title: '选择图片失败',
          icon: 'error'
        });
      }
    });
  },

  // 处理上传视频
  handleUploadVideo() {
    this._handleVideoOperation();
  },

  // 处理修改视频
  handleEditVideo() {
    const videoMedia = this.data.mediaList.find(item => item.mediaType === 'video');
    if (videoMedia) {
      this._handleVideoOperation(videoMedia.id);
    }
  },

  // 视频操作通用方法
  _handleVideoOperation(videoId = null) {
    wx.chooseMedia({
      count: 1,
      mediaType: ['video'],
      sourceType: ['album', 'camera'],
      maxDuration: 60,
      compressed: true, // 启用压缩
      camera: 'back',
      success: (res) => {
        const videoFile = res.tempFiles[0];
        
        // 检查文件大小（限制为100MB）
        if (videoFile.size > 100 * 1024 * 1024) {
          wx.showToast({
            title: '视频大小不能超过100MB',
            icon: 'none'
          });
          return;
        }

        wx.showLoading({ title: '上传中...' });
        
        // 构建表单数据
        const formData = {
          medMaterialId: this.data.materialId
        };
        
        // 如果是修改视频，添加videoId
        if (videoId) {
          formData.videoId = videoId;
        }
        
        // 上传文件
        wx.uploadFile({
          url: baseUrl+'/baseOperations/medMaterial/updateVideo',
          filePath: videoFile.tempFilePath,
          name: 'videoFile',
          formData: formData,
          header: {
            'content-type': 'multipart/form-data'
          },
          success: (uploadRes) => {
            try {
              const data = uploadRes.data ? JSON.parse(uploadRes.data) : null;
              console.log('上传响应数据：', data); // 添加日志
              if (data && data.status === "SUCCESS") {
                console.log('管理员id:', this.data.materialId); // 添加日志
                // 等待媒体信息加载完成
                this.loadMediaInfo(this.data.materialId).then(() => {
                  console.log('媒体信息重新加载完成'); // 添加日志
                  wx.showToast({
                    title: '操作成功',
                    icon: 'success',
                    duration: 2000
                  });
                }).catch(error => {
                  console.error('重新加载媒体信息失败：', error);
                  wx.showToast({
                    title: '更新成功，但刷新失败',
                    icon: 'none',
                    duration: 2000
                  });
                });
              } else {
                wx.showToast({
                  title: data?.message || '操作失败',
                  icon: 'error'
                });
              }
            } catch (error) {
              console.error('解析响应数据失败：', error);
              console.log('原始响应数据：', uploadRes.data);
              wx.showToast({
                title: '服务器响应格式错误',
                icon: 'error'
              });
            }
          },
          fail: (error) => {
            console.error('上传失败：', error);
            wx.showToast({ 
              title: '上传失败', 
              icon: 'error' 
            });
          },
          complete: () => {
            wx.hideLoading();
          }
        });
      },
      fail: (error) => {
        console.error('选择视频失败：', error);
        wx.showToast({ 
          title: '选择视频失败', 
          icon: 'error' 
        });
      }
    });
  },

  // 生成二维码
  generateQRCode: function() {
    wx.showLoading({ title: '生成中...' });
    wx.request({
      url: baseUrl+'/baseOperations/medMaterial/generateQRCode',
      method: 'POST',
      data: {
        medMaterialId: this.data.materialId
      },
      success: (res) => {
        if (res.data.status === 'SUCCESS') {
          this.setData({
            qrcodeUrl: baseUrl+`/${res.data.data}`,
            showQRCode: true
          });
        } else {
          wx.showToast({
            title: '生成失败',
            icon: 'error'
          });
        }
      },
      fail: () => {
        wx.showToast({
          title: '网络错误',
          icon: 'error'
        });
      },
      complete: () => {
        wx.hideLoading();
      }
    });
  },

  // 隐藏二维码
  hideQRCode: function() {
    this.setData({
      showQRCode: false
    });
  },

  // 阻止二维码容器的点击事件冒泡
  catchTapQRCode: function() {
    return;
  },

  // 删除药材
  handleDeleteMaterial: function() {
    const that = this;
    wx.showModal({
      title: '确认删除',
      content: '确定要删除？删除后无法恢复。',
      confirmText: '删除',
      confirmColor: '#ff4d4f',
      success: function(res) {
        if (res.confirm) {
          wx.showLoading({
            title: '删除中...',
            mask: true
          });

          wx.request({
            url: baseUrl+`/medMaterial/delete/${that.data.materialId}`,
            method: 'GET',
            success: function(res) {
              wx.hideLoading();
              if (res.data.status === 'SUCCESS') {
                wx.showToast({
                  title: '删除成功',
                  icon: 'success',
                  duration: 2000,
                  success: function() {
                    setTimeout(function() {
                      // 获取页面栈
                      const pages = getCurrentPages();
                      // 获取上一页实例
                      const prevPage = pages[pages.length - 2];
                      
                      // 根据来源页面刷新不同的列表
                      if (prevPage) {
                        if (that.data.fromPage === 'profile' && prevPage.route === 'pages/admin/profile/profile') {
                          prevPage.loadMaterialList();
                        } else if (that.data.fromPage === 'manage' && prevPage.route === 'pages/admin/medical-manage/medical-manage') {
                          // 重置数据并重新加载
                          prevPage.setData({
                            productList: [],
                            page: 1,
                            hasMore: true,
                            searchKeyword: ""
                          });
                            prevPage.loadData();
                        }
                      }
                      
                      // 返回上一页
                      wx.navigateBack();
                    }, 2000);
                  }
                });
              } else {
                wx.showToast({
                  title: '删除失败',
                  icon: 'error'
                });
              }
            },
            fail: function() {
              wx.hideLoading();
              wx.showToast({
                title: '网络错误',
                icon: 'error'
              });
            }
          });
        }
      }
    });
  }
})