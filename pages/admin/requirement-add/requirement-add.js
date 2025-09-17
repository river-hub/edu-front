import { baseUrl } from '../../../utils/api';
const app = getApp();

Page({
  data: {
    content: '',
    images: [],
    canPublish: false,
    types:[],
    selectedType:{}
  },
  onLoad(options) {
    this.fetchTypes();
  },
  onInput(e) {
    const content = e.detail.value;
    this.setData({
      content,
      canPublish: content.trim().length > 0 || this.data.images.length > 0
    });
  },
  bindPickerChange(e){
    const index = e.detail.value
    this.setData({
      selectedType: this.data.types[index]
    })
  },
  chooseImage() {
    const that = this;
    wx.chooseImage({
      count: 3 - that.data.images.length,
      sizeType: ['original', 'compressed'],
      sourceType: ['album', 'camera'],
      success(res) {
        const newImages = that.data.images.concat(res.tempFilePaths).slice(0, 3);
        that.setData({
          images: newImages,
          canPublish: that.data.content.trim().length > 0 || newImages.length > 0
        });
      }
    });
  },
  onDeleteImage(e) {
    const index = e.currentTarget.dataset.index;
    const images = this.data.images.slice();
    images.splice(index, 1);
    this.setData({
      images,
      canPublish: this.data.content.trim().length > 0 || images.length > 0
    });
  },
  onPreviewImage(e) {
    const index = e.currentTarget.dataset.index;
    wx.previewImage({
      current: this.data.images[index],
      urls: this.data.images
    });
  },
  onCancel() {
    wx.navigateBack();
  },
  onPublish() {


    if (!this.data.canPublish) return;
    const that = this;

    // 验证表单
    if (!this.validateForm()) {
      return;
    }

    wx.showLoading({ title: '发布中...' });

    // 构建请求数据
    const requestData = `content=${encodeURIComponent(this.data.content)}&userid=${app.globalData.adminInfo.id}&type=${this.data.selectedType.id}`;
    console.log('发送的请求数据:', requestData);

    // 发送内容和用户ID创建记录
    wx.request({
      url: baseUrl + '/baseOperations/medMaterial/ad',
      method: 'POST',
      header: {
        'content-type': 'application/x-www-form-urlencoded'
      },
      data: requestData,
      success: async function(res) {
        console.log('服务器响应:', res);
        if (res.statusCode === 200) {
          const result = res.data;
          console.log('解析后的响应数据:', result);
          if (result.status === 'SUCCESS') {
            
            const materialId = parseInt(result.data['id']);
            console.log('获取到的materialId:', materialId);
            
            // 如果有图片，依次上传图片
            if (that.data.images.length > 0) {
              try {
                // 依次上传每张图片
                for (const filePath of that.data.images) {
                  await new Promise((resolve, reject) => {
                    wx.uploadFile({
                      url: baseUrl + '/baseOperations/medMaterial/addOtherImage',
                      filePath: filePath,
                      name: 'newFile',
                      formData: {
                        medMaterialId: materialId
                      },
                      header: {
                        'Accept': 'application/json',
                        'Content-Type': 'multipart/form-data; boundary=XXX'
                      },
                      success: res => {
                        try {
                          console.log('图片上传响应:', res.data);
                          const data = JSON.parse(res.data);
                          if (data.status === 'SUCCESS') {
                            resolve(data);
                          } else {
                            reject(new Error(data.message || '上传图片失败'));
                          }
                        } catch (error) {
                          console.error('解析图片上传响应失败:', error);
                          reject(error);
                        }
                      },
                      fail: err => {
                        console.error('图片上传请求失败:', err);
                        reject(err);
                      }
                    });
                  });
                }

                wx.hideLoading();
                wx.showToast({
                  title: '发布成功',
                  icon: 'success',
                  duration: 2000,
                  success: function() {
                    setTimeout(function() {
                      wx.navigateBack();
                    }, 2000);
                  }
                });
              } catch (error) {
                wx.hideLoading();
                console.error('上传图片失败:', error);
                wx.showToast({
                  title: error.message || '上传图片失败',
                  icon: 'none',
                  duration: 3000
                });
              }
            } else {
              // 如果没有图片，直接显示成功
              wx.hideLoading();
              wx.showToast({
                title: '发布成功',
                icon: 'success',
                duration: 2000,
                success: function() {
                  setTimeout(function() {
                    wx.navigateBack();
                  }, 2000);
                }
              });
            }
          } else {
            wx.hideLoading();
            wx.showToast({
              title: res.data.message || '创建记录失败',
              icon: 'none',
              duration: 3000
            });
          }
        } else {
          wx.hideLoading();
          console.error('创建记录失败:', res);
          wx.showToast({
            title: '创建记录失败',
            icon: 'none',
            duration: 3000
          });
        }
      },
      fail: function(error) {
        wx.hideLoading();
        console.error('创建记录失败:', error);
        wx.showToast({
          title: '创建记录失败',
          icon: 'none',
          duration: 3000
        });
      }
    });
  },
  validateForm() {
    const { content,selectedType} = this.data;
    
    if (!content.trim()) {
      wx.showToast({ 
        title: '请输入描述内容', 
        icon: 'none' 
      });
      return false;
    }
    console.log("slectedType:"+selectedType)
    if(selectedType.id==undefined){
       wx.showToast({ 
         title: '请选择类别', 
         icon: 'none' 
     });
      return false;
    }
    return true
  },
  fetchTypes(){
    const that=this
    wx.request({
      url: baseUrl+'/baseOperations/medMaterial/getType',
      success:function(res){
   
        console.log("类型列表:"+res.data.data);
        that.setData({
          types:res.data.data
        })
      }
    })
  }
});
