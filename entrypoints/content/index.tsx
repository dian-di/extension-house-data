import { $$, getEle, scrollAndBlink } from '@/lib'
import './content.css'
interface DynamicObject {
  [key: string]: string | number | null
}

export function getAttrs(el: Element) {
  const res = {} as DynamicObject
  for (const key in el.attributes) {
    if (Number.isNaN(+key)) {
      res[key] = el.attributes[key].value
    }
  }
  return res
}

function getNumber(str: string | null | undefined): number {
  return Number((str || '').replace(/[^(\d|.)]/g, ''))
}

enum AreaType {
  Manual = 0, // 测量,
  Automatic = 1, // 套内,
}

type AreaInfo = {
  size: number
  type: AreaType
}

function getAutoAreaEle() {
  return getEle('.louceng+li')
}

function getAreaInfo(): AreaInfo {
  // 页面已有测量/套内面积
  const areaEle = getAutoAreaEle()
  let areaNum = 0
  // biome-ignore lint/complexity/noForEach: <explanation>
  areaEle?.childNodes.forEach((item) => {
    if (item.nodeType === 3 && item.textContent?.trim()) {
      areaNum = getNumber(item.textContent.trim())
    }
  })
  if (areaNum) {
    return {
      size: areaNum,
      type: AreaType.Automatic,
    }
  }
  const infoEle = document.getElementById('infoList')
  if (!infoEle) {
    return {
      size: 0,
      type: AreaType.Manual,
    }
  }
  const areaSize = Array.from($$('.col:nth-child(2)', infoEle))
    .map((item) => getNumber(item.textContent))
    .reduce((acc, cur) => acc + Number(cur), 0)
  return {
    size: getNum(areaSize),
    type: AreaType.Manual,
  }
}

function getNum(number: number) {
  return Number(number.toFixed(2))
}

export default defineContentScript({
  matches: ['<all_urls>'],
  async main() {
      const areaInfo: AreaInfo = getAreaInfo()
      if (!areaInfo.size) return
      const priceEle = getEle('.price-container .price')
      const priceTextEle = getEle('.price-container .price .text')
      const unitEle = getEle('.price-container .price .unit')
      const areaEle = getEle('.houseInfo .area')
      if (!areaEle) return
      const totalArea = getEle('.mainInfo', areaEle)
      const totalAreaNumber = getNumber(totalArea?.textContent)
      if (!priceEle || !areaEle) return
    
      // 为priceEle添加类
      priceEle.classList.add('sss-flex', 'sss-w-full')
      priceTextEle?.classList.add('sss-flex-1')
      unitEle?.classList.add('sss-mt-3', 'sss-ml-1')
      const totalPriceEle = getEle('.total', priceEle)
      const housePrice = Number(totalPriceEle?.textContent)
      const unitPrice = Math.ceil((housePrice * 10000) / areaInfo.size)
      const taxElTarget = getEle('.jing-item + .item')
      let hasTaxInfo = false
      const tax = taxElTarget?.querySelector('.number')?.textContent
      if (tax) hasTaxInfo = true
      const taxNumber = getNumber(tax)
      const agencyFee = [housePrice * 0.01, housePrice * 0.03]
      const totalPriceLow = (housePrice + taxNumber + agencyFee[0]).toFixed(2)
      const totalPriceHigh = (housePrice + taxNumber + agencyFee[1]).toFixed(2)
    
      // 装修情况
      const labelList = $$('#introduction .label')
      const decorateEle = labelList.find((item) => item.textContent?.trim() === '装修情况')
      const needRedecorate = decorateEle && decorateEle.nextSibling?.textContent?.trim() === '简装'
      let redecoratePriceLow = '0'
      let redecoratePriceMid = '0'
      let redecoratePriceHigh = '0'
      if (needRedecorate) {
        redecoratePriceLow = (areaInfo.size * 0.1).toFixed(2)
        redecoratePriceMid = (areaInfo.size * 0.2).toFixed(2)
        redecoratePriceHigh = (areaInfo.size * 0.3).toFixed(2)
      }
      // 跳转至测量/套内面积数据
      const goToAreaEle = () => {
        let scrollTarget: HTMLElement | null = null
        let target: HTMLElement | null = null
        if (areaInfo.type === AreaType.Manual) {
          scrollTarget = document.getElementById('layout')
          target = document.getElementById('infoList')
        } else {
          scrollTarget = document.getElementById('introduction')
          target = getAutoAreaEle() as HTMLElement | null
        }
        if (!scrollTarget || !target) return
        scrollAndBlink(scrollTarget)
      }
    
      const goToTaxEle = () => {
        const scrollTarget = getEle('.tab-tax') as HTMLElement
        const target = taxElTarget as HTMLElement
        if (!scrollTarget || !target) return
        scrollAndBlink(scrollTarget)
      }
    
      const goToDecorateEle = () => {
        const scrollTarget = getEle('#introduction .content') as HTMLElement
        const target = decorateEle?.parentElement as HTMLElement
        if (!scrollTarget || !target) return
        scrollAndBlink(scrollTarget)
      }
    
      const areaTarget = () => (
        // biome-ignore lint/a11y/useValidAnchor: <explanation>
        <a className="sss-cursor-pointer sss-text-primary" onClick={goToAreaEle}>
          {areaInfo.type === AreaType.Manual ? '测量面积' : '套内面积'}
        </a>
      )
    
      const taxTarget = () => (
        // biome-ignore lint/a11y/useValidAnchor: <explanation>
        <span className="sss-underline sss-text-green" onClick={goToTaxEle}>
          {tax}
        </span>
      )
    
      const decorateTarget = () => (
        // biome-ignore lint/a11y/useValidAnchor: <explanation>
        <a className="sss-cursor-pointer sss-text-primary" onClick={goToDecorateEle}>
          {needRedecorate ? '简装' : '精装'}
        </a>
      )
    
      const priceInfoEle = (
        <div className="sss-my-1">
          <div className="sss-text-xs sss-text-info">
            {hasTaxInfo ? (
              <span>
                <span className="sss-cursor-pointer sss-text-lg sss-font-semibold sss-text-warning hover:sss-underline">
                  {taxTarget()}
                  <span className="sss-text-xs sss-font-normal">万</span>
                </span>
                税费
              </span>
            ) : (
              ''
            )}
            <span>
              <span className="sss-text-lg sss-font-semibold sss-text-warning">
                {agencyFee[0].toFixed(2)}~{agencyFee[1].toFixed(2)}
                <span className="sss-text-xs sss-font-normal">万</span>
              </span>
              中介费
            </span>
          </div>
          <div className="sss-my-1 sss-text-xs sss-text-info">
            <span className="sss-text-lg sss-font-semibold sss-text-warning">
              {totalPriceLow}~{totalPriceHigh}
              <span className="sss-text-xs sss-font-normal">万</span>
            </span>
            购房总成本{hasTaxInfo ? '' : '(不含税费)'}
          </div>
          <div className="sss-mt-2 sss-text-sm sss-text-info sss-border sss-border-primary sss-p-1 sss-rounded-sm sss-bg-secondary">
            <div className="sss-mb-2">装修成本(当前房屋为{decorateTarget()})</div>
            <div>
              {needRedecorate ? (
                <div className="sss-flex sss-items-center sss-justify-between">
                  <div className="sss-font-semibold sss-text-warning">
                    <div className="sss-text-sm sss-font-normal">{redecoratePriceLow}万</div>
                    <div className="sss-text-xs sss-font-normal sss-text-info">(1000/㎡)</div>
                  </div>
                  <div className="sss-font-semibold sss-text-warning">
                    <div className="sss-text-sm sss-font-normal">{redecoratePriceMid}万</div>
                    <div className="sss-text-xs sss-font-normal sss-text-info">(2000/㎡)</div>
                  </div>
                  <div className="sss-font-semibold sss-text-warning">
                    <div className="sss-text-sm sss-font-normal">{redecoratePriceHigh}万</div>
                    <div className="sss-text-xs sss-font-normal sss-text-info">(3000/㎡)</div>
                  </div>
                </div>
              ) : (
                <div className="sss-font-semibold sss-text-warning">
                  0<span className="sss-text-xs sss-font-normal">万</span>
                </div>
              )}
            </div>
          </div>
        </div>
      ) as unknown as HTMLElement
    
      // 测量/套内面积对应价格
      const finalPriceEle = (
        <div className="final-price-ele sss-my-1 sss-flex sss-items-center">
          <div className="sss-text-xs">
            <span className="sss-text-lg sss-font-semibold sss-text-warning">{unitPrice}</span>元/平米
            <span className="sss-text-info">(根据{areaTarget()}计算)</span>
          </div>
        </div>
      ) as unknown as HTMLElement
    
      // 测量/套内面积
      const finalAreaEle = (
        <div className="final-area-ele sss-my-1 sss-flex sss-w-[150px] sss-items-center">
          <div className="sss-text-xs">
            <span className="sss-text-lg sss-font-semibold sss-text-warning">{areaInfo.size}</span>平米
            <span className="sss-text-info">({areaTarget()})</span>
          </div>
        </div>
      ) as unknown as HTMLElement
    
      // 得房率
      const efficiencyRatio = `${((areaInfo.size / totalAreaNumber) * 100).toFixed(2)}%`
    
      const efficiencyRatioEle = (
        <div className="sss-flex sss-items-center">
          <div className="sss-text-xs">
            <span className="sss-text-lg sss-font-semibold sss-text-warning">{efficiencyRatio}</span>
            <span>得房率</span>
            <span className="sss-text-info">(根据{areaTarget()}计算)</span>
          </div>
        </div>
      ) as unknown as HTMLElement
    
      const subInfoEle = getEle('.subInfo', areaEle) as HTMLElement
      getEle('.text', priceEle)?.insertBefore(
        finalPriceEle,
        getEle('.text .tax', priceEle) as HTMLElement,
      )
      areaEle.insertBefore(finalAreaEle, subInfoEle)
      areaEle.insertBefore(efficiencyRatioEle, subInfoEle)
      const priceContainer = getEle('.price-container .price div.text')
      priceContainer?.appendChild(priceInfoEle)
  },
})
